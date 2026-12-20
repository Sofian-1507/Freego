// Pure functions that turn decisions into an ECharts option. No React, no DOM.
import { formatDate, formatMonth } from './format.js';

export const NODE_X = 200; // month labels and curved links sit to the left of this column
const ROW = 56;
const MONTH_ROW = 40;
const PAD = 16;

const TEXT = '#323235';
const MUTED = '#5F5F61';
const LINE = '#7B7A7D';
const COBALT = '#1E40AF';
const BACKGROUND = '#FCF8F9';

// Each status differs by shape as well as colour
export const STATUS = {
  proposed: { label: 'Proposed', symbol: 'circle', color: '#635B77', hollow: true },
  accepted: { label: 'Accepted', symbol: 'circle', color: TEXT },
  rejected: { label: 'Rejected', symbol: 'diamond', color: '#9E3F4E' },
  superseded: { label: 'Superseded', symbol: 'rect', color: LINE },
};

// Titles, tags and names are typed by users and the tooltip is HTML, so escape them
export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Positions go by order, not by time, so decisions on the same date never overlap.
// `decisions` must already be sorted newest first.
export const layoutTimeline = (decisions) => {
  const nodes = [];
  const months = [];
  let y = PAD;
  for (const decision of decisions) {
    const label = formatMonth(decision.createdAt);
    if (months.at(-1)?.label !== label) {
      months.push({ label, y: y + MONTH_ROW / 2 });
      y += MONTH_ROW;
    }
    nodes.push({ decision, y: y + ROW / 2 });
    y += ROW;
  }
  return { nodes, months, height: y + PAD };
};

// A positive result bends the line to the left, whichever way it points. Long links
// get a smaller curveness so they don't swing off the chart.
const curve = (fromY, toY, bulge, max) =>
  Math.sign(fromY - toY) * Math.min(max, bulge / Math.abs(fromY - toY));

const buildLinks = (nodes, activeId) => {
  const yOf = new Map(nodes.map((n) => [n.decision._id, n.y]));
  const links = [];

  for (const { decision: d, y } of nodes) {
    // Supersede: solid arrow from old to new. Skipped if the other end is filtered out.
    if (d.supersededBy && yOf.has(d.supersededBy)) {
      const active = activeId === d._id || activeId === d.supersededBy;
      links.push({
        source: d._id,
        target: d.supersededBy,
        symbol: ['none', 'arrow'],
        symbolSize: 8,
        lineStyle: {
          type: 'solid',
          width: active ? 2 : 1,
          color: active ? COBALT : LINE,
          curveness: curve(y, yOf.get(d.supersededBy), 100, 0.5),
        },
      });
    }

    // Related: dashed, and only for the decision being hovered or focused
    if (d._id === activeId) {
      for (const otherId of d.related.filter((id) => yOf.has(id))) {
        links.push({
          source: d._id,
          target: otherId,
          symbol: ['none', 'none'],
          lineStyle: { type: 'dashed', width: 1.5, color: COBALT, curveness: curve(y, yOf.get(otherId), 140, 0.7) },
        });
      }
    }
  }
  return links;
};

const tooltipHtml = (d, adrId) =>
  [
    `<strong>${escapeHtml(d.title)}</strong>`,
    `${adrId} · ${formatDate(d.createdAt)}`,
    `Status: ${STATUS[d.status].label}`,
    `Author: ${escapeHtml(d.author?.name ?? 'Unknown')}`,
    `Tags: ${d.tags.length ? escapeHtml(d.tags.join(', ')) : 'none'}`,
  ].join('<br>');

export const buildTimelineOption = ({ decisions, ids, width, activeId }) => {
  const { nodes, months, height } = layoutTimeline(decisions);
  const byId = new Map(decisions.map((d) => [d._id, d]));

  // Invisible helper points: month labels, and two corners (see below)
  const helper = (name, x, y, label) => ({
    name,
    x,
    y,
    symbolSize: label ? 1 : 0,
    itemStyle: { opacity: 0 },
    tooltip: { show: false },
    label: label
      ? { show: true, position: 'right', formatter: label, color: TEXT, fontFamily: 'Mona Sans', fontSize: 14, fontWeight: 600 }
      : { show: false },
  });

  const decisionNodes = nodes.map(({ decision: d, y }) => {
    const status = STATUS[d.status];
    // "|" and "}" are part of ECharts rich-text markup, so swap them for lookalikes
    const title = d.title.replaceAll('|', '∣').replaceAll('}', '｝');
    return {
      name: d._id,
      isDecision: true,
      x: NODE_X,
      y,
      symbol: status.symbol,
      symbolSize: d._id === activeId ? 18 : 14,
      itemStyle: status.hollow
        ? { color: BACKGROUND, borderColor: status.color, borderWidth: 1.5 }
        : { color: status.color },
      label: {
        show: true,
        position: 'right',
        // Cuts long titles with "…". ECharts only reads these two here, not inside `rich`.
        width: Math.max(80, width - NODE_X - 32),
        overflow: 'truncate',
        formatter: () => `{meta|${ids.get(d._id)}  ${formatDate(d.createdAt)}}\n{title|${title}}`,
        rich: {
          meta: { fontFamily: 'Reddit Mono', fontSize: 12, lineHeight: 16, color: MUTED },
          title: { fontFamily: 'Commissioner', fontSize: 14, lineHeight: 20, color: TEXT },
        },
      },
    };
  });

  const option = {
    animation: false,
    tooltip: {
      confine: true,
      backgroundColor: '#F6F3F4',
      borderWidth: 0,
      padding: 12,
      textStyle: { color: TEXT, fontFamily: 'Commissioner', fontSize: 14 },
      extraCssText: 'box-shadow:none;border-radius:4px;max-width:320px;white-space:normal;',
      formatter: (p) =>
        p.data?.isDecision ? tooltipHtml(byId.get(p.data.name), ids.get(p.data.name)) : '',
    },
    series: [
      {
        type: 'graph',
        layout: 'none',
        // ECharts fits the points into this box. Corner points at (0,0) and (width,height)
        // make the box and the points the same size, so x and y above are real pixels.
        left: 0,
        top: 0,
        width,
        height,
        data: [
          helper('corner-start', 0, 0),
          helper('corner-end', width, height),
          ...months.map((m) => helper(`month-${m.label}`, 0, m.y, m.label)),
          ...decisionNodes,
        ],
        links: buildLinks(nodes, activeId),
      },
    ],
  };

  return { option, height };
};
