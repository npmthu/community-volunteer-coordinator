import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';

interface PersonalInformationProps {
  isEditing: boolean;
  email: string;
  displayRole: string;
  fullName: string;
  phone: string;
  draftFullName: string;
  draftPhone: string;
  onFullNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  fullNameError?: string | null;
  phoneError?: string | null;
}

export function PersonalInformation({
  isEditing,
  email,
  displayRole,
  fullName,
  phone,
  draftFullName,
  draftPhone,
  onFullNameChange,
  onPhoneChange,
  fullNameError,
  phoneError,
}: PersonalInformationProps) {
  const renderValue = (value: string) =>
    value.trim() ? (
      <dd className="mt-1 text-sm font-medium text-foreground">{value}</dd>
    ) : (
      <dd className="mt-1 text-sm italic text-muted-foreground">
        Not updated
      </dd>
    );

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-semibold">Personal Information</h3>

        <p className="mt-1 text-sm text-muted-foreground">
          {isEditing
            ? 'Update your personal information.'
            : 'View your account details.'}
        </p>
      </div>

      {isEditing ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-full-name">Full Name</Label>
            <Input
              id="profile-full-name"
              value={draftFullName}
              autoComplete="name"
              error={!!fullNameError}
              aria-invalid={!!fullNameError}
              aria-describedby={
                fullNameError ? 'profile-full-name-error' : undefined
              }
              onChange={(event) => onFullNameChange(event.target.value)}
            />
            {fullNameError && (
              <p
                id="profile-full-name-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {fullNameError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              value={draftPhone}
              placeholder="Enter your phone number"
              type="tel"
              autoComplete="tel"
              error={!!phoneError}
              aria-invalid={!!phoneError}
              aria-describedby={phoneError ? 'profile-phone-error' : undefined}
              onChange={(event) => onPhoneChange(event.target.value)}
            />
            {phoneError && (
              <p
                id="profile-phone-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {phoneError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-email">Email Address</Label>
            <Input id="profile-email" value={email} disabled />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-role">Role</Label>
            <Input id="profile-role" value={displayRole} disabled />
          </div>
        </div>
      ) : (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          <div>
            <dt className="text-[15px] font-semibold text-muted-foreground">
              Full Name
            </dt>
            {renderValue(fullName)}
          </div>

          <div>
            <dt className="text-[15px] font-semibold text-muted-foreground">
              Phone Number
            </dt>
            {renderValue(phone)}
          </div>

          <div>
            <dt className="text-[15px] font-semibold text-muted-foreground">
              Email Address
            </dt>
            {renderValue(email)}
          </div>

          <div>
            <dt className="text-[15px] font-semibold text-muted-foreground">
              Role
            </dt>
            {renderValue(displayRole)}
          </div>
        </dl>
      )}
    </div>
  );
}