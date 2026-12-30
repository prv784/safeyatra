import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client.js';
import Modal, { ConfirmModal } from '../components/Modal.jsx';
import { useLive } from './NotificationContext.jsx';

const SOSContext = createContext(null);
export const useSOS = () => useContext(SOSContext);

export function SOSProvider({ children }) {
  const [active, setActive] = useState(null);
  const [sending, setSending] = useState(false);
  const [askCancel, setAskCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [locationProblem, setLocationProblem] = useState(null);

  const load = useCallback(async () => {
    const { data } = await api.get('/sos/mine?active=true');
    setActive(data.items[0] || null);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);
  useLive(['sos:updated'], () => load().catch(() => {}));

  const post = async (coords) => {
    setSending(true);
    try {
      const { data } = await api.post('/sos', coords || {});
      setActive(data.alert);
      toast.success('SOS sent. Administrators have been alerted.');
    } catch (err) {
      if (err.response?.status === 409) {
        setActive(err.response.data.alert);
        toast('You already have an active SOS.');
      } else {
        toast.error(errorMessage(err, 'The SOS could not be sent. Call 112 if it is urgent.'));
      }
    } finally {
      setSending(false);
    }
  };

  // Asks the browser for GPS permission first; the location is only sent with the SOS itself.
  const sendSOS = () => {
    if (sending || active) return;
    if (!navigator.geolocation) return setLocationProblem('This browser cannot share a location.');
    setSending(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => post({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      (err) => {
        setSending(false);
        setLocationProblem(err.code === 1 ? 'Location permission was blocked.' : 'We could not get a GPS fix.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const cancelSOS = async () => {
    setCancelling(true);
    try {
      await api.patch(`/sos/${active._id}/cancel`);
      setActive(null);
      setAskCancel(false);
      toast.success('SOS cancelled.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <SOSContext.Provider value={{ active, sending, sendSOS, requestCancel: () => setAskCancel(true) }}>
      {children}
      {askCancel && (
        <ConfirmModal
          title="Cancel your SOS?"
          text="Only cancel if you pressed the button by mistake or no longer need help. Administrators will be told it was cancelled."
          confirmLabel="Yes, cancel SOS"
          danger
          busy={cancelling}
          onConfirm={cancelSOS}
          onClose={() => setAskCancel(false)}
        />
      )}
      {locationProblem && (
        <Modal
          title="Location not available"
          onClose={() => setLocationProblem(null)}
          footer={
            <>
              <button className="btn-outline" onClick={() => { setLocationProblem(null); sendSOS(); }}>
                Try again
              </button>
              <button className="btn-danger" onClick={() => { setLocationProblem(null); post(null); }}>
                Send SOS without location
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">{locationProblem} Allow location access in your browser, or send the alert without it. Without a location, responders will have to call you to find out where you are.</p>
        </Modal>
      )}
    </SOSContext.Provider>
  );
}
