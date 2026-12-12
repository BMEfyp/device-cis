import { DeviceForm } from "@/components/DeviceForm";

export default function NewDevicePage() {
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <h1>Register device</h1>
          <p className="muted">
            Equipment maintenance record only — do not enter patient information.
          </p>
        </div>
      </div>
      <DeviceForm mode="create" />
    </section>
  );
}
