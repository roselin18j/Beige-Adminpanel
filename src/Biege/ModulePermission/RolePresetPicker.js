import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

// Named roles (Catalog Manager, Order Manager, Support, AI Manager, Dermatologist). Choosing one
// fills in the permission grid below, which can still be adjusted.
export default function RolePresetPicker({ value, onApply }) {
  const [presets, setPresets] = useState([]);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url: "/role-presets", method: "GET" })
      .then((result) => { if (active) setPresets(result?.data || []); })
      .catch(() => { if (active) setPresets([]); });
    return () => { active = false; };
  }, []);

  const selected = presets.find(({ key }) => key === value);
  return (
    <div className="col-12">
      <label htmlFor="role-preset" className="form-label">Role</label>
      <select id="role-preset" className="form-select" value={value || ""}
        onChange={(event) => {
          const preset = presets.find(({ key }) => key === event.target.value);
          onApply(event.target.value, preset ? preset.permissions : null);
        }}>
        <option value="">Custom permissions</option>
        {presets.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
      </select>
      <div className="form-text">
        {selected ? `${selected.description} Choosing a role replaces the permissions below; you can still adjust them.`
          : "Choose a role to fill in its usual permissions, or set them yourself."}
      </div>
    </div>
  );
}
