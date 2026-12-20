import { useEffect, useState } from 'react';
import api from '../services/api';

// Asks the server whether new accounts can be created.
// null while waiting. If the question fails, true: the form shows and the server decides.
export default function useSignupOpen() {
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let ignore = false;
    api
      .get('/auth/config')
      .then((res) => !ignore && setOpen(res.data.data.signupOpen))
      .catch(() => !ignore && setOpen(true));
    return () => {
      ignore = true;
    };
  }, []);

  return open;
}
