
import { Button } from '@/shared/components/Button';

interface ProfileHeaderProps {
  fullName: string;
  email: string;
  displayRole: string;
  isEditing: boolean;
  onEdit: () => void;
}

export function ProfileHeader({
  fullName,
  email,
  displayRole,
  isEditing,
  onEdit,
}: ProfileHeaderProps) {
  return (
    <div className="flex flex-col gap-5 border-b border-border p-6 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-semibold">
          {fullName || 'Name not available'}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {email}
        </p>

        <span className="mt-2 inline-flex rounded-full bg-[#e8efe5] px-3 py-1 text-xs font-semibold text-[#3f5139]">
          {displayRole}
        </span>
      </div>

      {!isEditing && (
        <Button
          type="button"
          className="bg-[#4F7D45] text-white hover:bg-[#3F6538]"
          onClick={onEdit}
        >
          Edit Profile
        </Button>
      )}
    </div>
  );
}
