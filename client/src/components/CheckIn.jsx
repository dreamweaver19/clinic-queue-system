import { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { FiCamera, FiMaximize } from "react-icons/fi";
import API from "../api/api";
import Modal from "./Modal";
import Button from "./Button";
import { useToast } from "../context/ToastContext";

export function PatientPass({ visit }) {
  const [pass, setPass] = useState(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!pass) return;
    const timer = setTimeout(
      () => setExpired(true),
      Math.max(0, Date.parse(pass.expires) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [pass]);
  async function open() {
    setBusy(true);
    try {
      const { data } = await API.post("/appointments/pass/" + visit._id);
      setExpired(false);
      setPass(data);
    } catch (e) {
      showToast(
        e.response?.data?.message || "Could not get a pass. Try again.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }
  if (visit.checkedInAt) return <span className="arrived">Checked in</span>;
  return (
    <>
      <Button size="sm" icon={<FiMaximize />} loading={busy} onClick={open}>
        Check-in QR
      </Button>
      <Modal
        isOpen={!!pass}
        onClose={() => setPass(null)}
        title={"Arrival pass · #" + visit.queueNumber}
      >
        <div className="pass-box">
          {expired ? (
            <>
              <p>This pass has expired.</p>
              <Button onClick={open} loading={busy}>
                New pass
              </Button>
            </>
          ) : (
            pass && (
              <>
                <p>Show this to the receptionist.</p>
                <QRCodeSVG
                  value={pass.code}
                  size={208}
                  marginSize={4}
                  level="M"
                  title="Check-in code"
                />
                <strong>{pass.code.match(/.{4}/g).join(" ")}</strong>
                <p>
                  Single use · Valid until{" "}
                  {new Date(pass.expires).toLocaleTimeString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST today
                </p>
              </>
            )
          )}
        </div>
      </Modal>
    </>
  );
}

function Camera({ read }) {
  const video = useRef(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let closed = false,
      stream,
      timer;
    const stop = () => stream?.getTracks().forEach((t) => t.stop());
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (closed) return stop();
        const el = video.current;
        el.srcObject = stream;
        await el.play();
        const { default: decode } = await import("jsqr");
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        canvas.width = 480;
        canvas.height = Math.round((480 * el.videoHeight) / el.videoWidth);
        function scan() {
          if (closed) return;
          const { width, height } = canvas;
          ctx.drawImage(el, 0, 0, width, height);
          const result = decode(
            ctx.getImageData(0, 0, width, height).data,
            width,
            height,
          );
          if (result && /^[A-F0-9]{12}$/.test(result.data)) {
            stop();
            read(result.data);
            return;
          }
          timer = setTimeout(scan, 180);
        }
        scan();
      } catch {
        stop();
        if (!closed) setError(true);
      }
    }
    start();
    return () => {
      closed = true;
      clearTimeout(timer);
      stop();
    };
  }, [read]);
  return error ? (
    <p role="status">Camera unavailable. Enter the code below.</p>
  ) : (
    <video aria-label="Scan an arrival pass" muted playsInline ref={video} />
  );
}

export function ReceptionScan() {
  const [open, setOpen] = useState(false),
    [camera, setCamera] = useState(false),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  function close() {
    setOpen(false);
    setCamera(false);
    setError("");
    setCode("");
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post("/appointments/check-in", {
        code: code.replace(/\s/g, "").toUpperCase(),
      });
      close();
      showToast("Ticket #" + data.queueNumber + " checked in", "success");
    } catch (e) {
      setError(e.response?.data?.message || "Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        variant="secondary"
        icon={<FiCamera />}
        onClick={() => setOpen(true)}
      >
        Check in patient
      </Button>
      <Modal isOpen={open} title="Check in patient" onClose={close}>
        <form className="pass-box" onSubmit={submit}>
          {camera ? (
            <Camera read={setCode} />
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCamera(true)}
            >
              Scan with camera
            </Button>
          )}
          <label>
            Code under the QR image
            <input
              autoComplete="off"
              maxLength={16}
              placeholder="XXXX XXXX XXXX"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <Button
            type="submit"
            loading={busy}
            disabled={code.replace(/\s/g, "").length !== 12}
          >
            Confirm check-in
          </Button>
        </form>
      </Modal>
    </>
  );
}
