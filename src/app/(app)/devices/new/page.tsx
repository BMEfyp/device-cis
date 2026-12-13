import { DeviceForm } from "@/components/DeviceForm";
import { getSession } from "@/lib/auth";
import { canApproveReturnToService } from "@/lib/roles";

export default async function NewDevicePage() {
  const session = await getSession();
  const allowReturnToService = session
    ? canApproveReturnToService(session.role)
    : false;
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
      <DeviceForm mode="create" allowReturnToService={allowReturnToService} />
    </section>
  );
}
