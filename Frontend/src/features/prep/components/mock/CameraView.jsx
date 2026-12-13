import { useEffect, useRef, useState } from "react";

// A mirror of the student's own camera. Nothing is recorded or sent anywhere.
const CameraView = () => {
    const videoRef = useRef(null);
    const [blocked, setBlocked] = useState(false);

    useEffect(() => {
        let stream = null;
        let gone = false;
        const open = async () => {
            try {
                const media = await navigator.mediaDevices.getUserMedia({ video: true });
                if (gone) { media.getTracks().forEach((t) => t.stop()); return; }
                stream = media;
                if (videoRef.current) videoRef.current.srcObject = media;
            } catch {
                setBlocked(true);
            }
        };
        open();
        return () => {
            gone = true;
            stream?.getTracks().forEach((t) => t.stop());
        };
    }, []);

    if (blocked) return <p className="muted small">The camera is not available. The interview works without it.</p>;
    return <video ref={videoRef} className="mock-camera" autoPlay muted playsInline aria-label="Your camera" />;
};

export default CameraView;
