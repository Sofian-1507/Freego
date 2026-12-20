import { useEffect, useRef, useState } from 'react';
// Only the parts we use, to keep the bundle small
import * as echarts from 'echarts/core';
import { GraphChart } from 'echarts/charts';
import { TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { buildTimelineOption } from '../utils/timelineOption';

echarts.use([GraphChart, TooltipComponent, SVGRenderer]);

export default function TimelineChart({ decisions, ids, activeId, onActive, onOpen }) {
  const box = useRef(null); // the div ECharts draws into
  const chart = useRef(null);
  const [width, setWidth] = useState(0);

  // Create the chart once, watch the width, and clean both up when leaving the page
  useEffect(() => {
    // The div is still empty, so give a dummy size. The first draw sets the real one.
    const instance = echarts.init(box.current, null, { renderer: 'svg', width: 1, height: 1 });
    chart.current = instance;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(box.current);
    return () => {
      observer.disconnect();
      instance.dispose();
    };
  }, []);

  useEffect(() => {
    const instance = chart.current;
    instance.on('mouseover', (p) => p.data?.isDecision && onActive(p.data.name));
    instance.on('mouseout', () => onActive(null));
    instance.on('click', (p) => p.data?.isDecision && onOpen(p.data.name));
    return () => {
      if (instance.isDisposed()) return;
      instance.off('mouseover');
      instance.off('mouseout');
      instance.off('click');
    };
  }, [onActive, onOpen]);

  // Redraw when the data, the highlighted decision or the width changes
  useEffect(() => {
    if (!width) return;
    const instance = chart.current;
    const { option, height } = buildTimelineOption({ decisions, ids, width, activeId });
    if (instance.getWidth() !== width || instance.getHeight() !== height) {
      box.current.style.height = `${height}px`; // grows with the number of decisions
      instance.resize({ width, height });
    }
    instance.setOption(option);
  }, [decisions, ids, activeId, width]);

  // Hidden from screen readers: the list below the chart has the same content
  return <div ref={box} aria-hidden="true" className="w-full overflow-hidden cursor-pointer" />;
}
