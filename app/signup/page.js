import Image from "next/image";
import PortalShell from "../components/PortalShell";
import { PortalLanding } from "../components/PortalAuth";
/** @module 注册页 */
export default function SignupPage() {
  return (
    <PortalShell>
      <PortalLanding
        illustration={
          <div className="illustration">
            <Image
              src="/signup-story.webp"
              alt=""
              fill
              sizes="(max-width: 435px) 100vw, 435px"
              style={{ objectFit: "cover" }}
            />
          </div>
        }
      />
    </PortalShell>
  );
}
