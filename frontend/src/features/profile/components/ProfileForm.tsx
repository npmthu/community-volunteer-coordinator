
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';

type ProfileRole = 'COORDINATOR' | 'VOLUNTEER' | (string & {});

interface ProfileFormProps {
  fullName: string;
  email: string;
  role: ProfileRole;
}

export function ProfileForm({ fullName, email, role }: ProfileFormProps) {

  const displayRole =
    role === 'VOLUNTEER' ? 'Volunteer' : 'Coordinator';

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-5 border-b border-border p-6 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">
            {fullName || 'Name not available'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{email}</p>
          <span className="mt-2 inline-flex rounded-full bg-[#e8efe5] px-3 py-1 text-xs font-semibold text-[#3f5139]">
            {displayRole}
          </span>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <div>
          <h3 className="text-lg font-semibold">Personal Information</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            View your account details.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-full-name">Full Name</Label>
            <Input
              id="profile-full-name"
              value={fullName}
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              value=""
              placeholder="Not available"
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-email">Email Address</Label>
            <Input
              id="profile-email"
              value={email}
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Input value={displayRole} disabled />
          </div>
        </div>
      </div>
    </section>
  );
}
