import { useEffect, useState } from "react";
import Modal from "./Modal";
export default function Install() {
  const [prompt, setPrompt] = useState(null),
    [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone,
  );
  useEffect(() => {
    const ready = (e) => {
      e.preventDefault();
      setPrompt(e);
    };
    const done = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (installed) return null;
  return (
    <>
      <button
        onClick={async () => {
          if (!prompt) return setHelp(true);
          await prompt.prompt();
          setPrompt(null);
        }}
      >
        Install app
      </button>
      <Modal
        isOpen={help}
        onClose={() => setHelp(false)}
        title="Install ClinicQ"
      >
        <p>
          In Chrome or Edge, choose Install from your browser menu if available.
          On iPhone, open Safari, tap Share and choose Add to Home Screen.
        </p>
        <p>You need a connection to view live tickets or book visits.</p>
      </Modal>
    </>
  );
}
