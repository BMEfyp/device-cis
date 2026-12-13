import { notFound } from "next/navigation";
import { DeviceForm } from "@/components/DeviceForm";
import { getSession } from "@/lib/auth";
import { getDeviceById } from "@/lib/devices";
import { canApproveReturnToService } from "@/lib/roles";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EditDevicePage({ params }: Props) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isFinite(id)) notFound();
  const device = await getDeviceById(id);
  if (!device) notFound();
  const session = await getSession();
  const allowReturnToService = session
    ? canApproveReturnToService(session.role)
    : false;

  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <h1>Edit device</h1>
          <p className="muted">
            Updating <span className="mono">{device.device_id}</span>
          </p>
        </div>
      </div>
      <DeviceForm
        mode="edit"
        initial={device}
        allowReturnToService={allowReturnToService}
      />
    </section>
  );
}
