
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';

interface PersonalInformationProps {
  isEditing: boolean;
  email: string;
  displayRole: string;
  savedFullName: string;
  savedPhone: string;
  draftFullName: string;
  draftPhone: string;
  onFullNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  phoneError?: string | null;
}

export function PersonalInformation({
  isEditing,
  email,
  displayRole,
  savedFullName,
  savedPhone,
  draftFullName,
  draftPhone,
  onFullNameChange,
  onPhoneChange,
  phoneError,
}: PersonalInformationProps) {
  const renderValue = (value: string) =>
    value.trim() ? (
      <dd className="mt-1 text-sm font-medium text-[#111827]">
        {value}
      </dd>
    ) : (
      <dd className="mt-1 text-sm italic text-gray-400">
        Not updated
      </dd>
    );

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-semibold">
          Personal Information
        </h3>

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
              onChange={(event) =>
                onFullNameChange(event.target.value)
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              value={draftPhone}
              placeholder="Enter your phone number"
              type="tel"
              error={!!phoneError}
              aria-invalid={!!phoneError}
              aria-describedby={phoneError ? 'profile-phone-error' : undefined}
              onChange={(event) =>
                onPhoneChange(event.target.value)
              }
            />
            {phoneError && (
              <p
                id="profile-phone-error"
                className="text-sm text-red-600"
                role="alert"
              >
                {phoneError}
              </p>
            )}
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
            <Label htmlFor="profile-role">Role</Label>
            <Input
              id="profile-role"
              value={displayRole}
              disabled
            />
          </div>
        </div>
      ) : (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          <div>
            <dt className="text-[15px] font-semibold text-gray-600">
              Full Name
            </dt>
            {renderValue(savedFullName)}
          </div>

          <div>
            <dt className="text-[15px] font-semibold text-gray-600">
              Phone Number
            </dt>
            {renderValue(savedPhone)}
          </div>

          <div>
            <dt className="text-[15px] font-semibold text-gray-600">
              Email Address
            </dt>
            {renderValue(email)}
          </div>

          <div>
            <dt className="text-[15px] font-semibold text-gray-600">
              Role
            </dt>
            {renderValue(displayRole)}
          </div>
        </dl>
      )}
    </div>
  );
}
