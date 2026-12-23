import { useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

export default function ScanPhoto({ path }) {
  const [image, setImage] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function show() {
    setBusy(true);
    setNotice("");
    try {
      const result = await makeApiRequest({ method: "GET", url: "api/admin/v1/ai/" + path });
      setImage(result.image);
    } catch (error) {
      setNotice(error.response?.data?.message || "Unable to open this photo.");
    } finally { setBusy(false); }
  }

  return <div>
    <button type="button" className="btn btn-outline-dark btn-sm" disabled={busy}
      onClick={image ? () => setImage("") : show}>
      {busy ? "Opening…" : image ? "Hide face photo" : "View face photo"}
    </button>
    {notice && <p role="alert" className="mt-2 text-danger">{notice}</p>}
    {image && <img className="d-block mt-2 rounded-3" width={224} height={224} alt="Private, opted-in scan portrait"
      src={`data:image/jpeg;base64,${image}`} draggable={false} onContextMenu={(event) => event.preventDefault()} />}
  </div>;
}
