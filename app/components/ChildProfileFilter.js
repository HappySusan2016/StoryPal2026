import Link from "next/link";
import { useTranslation } from "../hooks/useTranslation";

/** @module Child Profile Filter */
export default function ChildProfileFilter({ passports, selectedId, onSelect, showCreateLink = false }) {
  const { t } = useTranslation();

  return (
    <div className={showCreateLink ? "dashboard-profile-filter" : undefined}>
      <div className="kid-pick" role="group" aria-label={t("Select your profile")}>
        <button type="button" aria-pressed={!selectedId} onClick={() => onSelect("")}>
          {t("Everyone")}
        </button>
        {passports.map(({ id, childName }) => (
          <button key={id} type="button" aria-pressed={selectedId === id} onClick={() => onSelect(id)}>
            {childName}
          </button>
        ))}
      </div>
      {showCreateLink && (
        <Link className="secondary profile-filter-create" href="/profiles/new">
          <span className="profile-filter-plus" aria-hidden="true" />
          {t("Create profile")}
        </Link>
      )}
    </div>
  );
}
