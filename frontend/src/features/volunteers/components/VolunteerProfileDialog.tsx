import { Lock } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Dialog } from '@/shared/components/Dialog';

import type { GetVolunteerProfileQuery } from '@/generated/graphql';

interface VolunteerProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  profile: GetVolunteerProfileQuery['volunteerProfile'] | null;
  isLoading?: boolean;
  errorMessage?: string;
}

function ProfileField({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words text-sm text-foreground">{value || 'Not specified'}</p>
    </div>
  );
}

export function VolunteerProfileDialog({
  isOpen,
  onClose,
  profile,
  isLoading = false,
  errorMessage,
}: VolunteerProfileDialogProps) {
  const privateProfile = profile?.canViewPrivateProfile ? profile.privateProfile : null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Volunteer Profile"
      className="coordinator-theme max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl p-5"
    >
      <div className="space-y-4">
        {isLoading ? (
          <p role="status" className="py-8 text-center text-sm text-muted-foreground">
            Loading volunteer profile...
          </p>
        ) : errorMessage ? (
          <p role="alert" className="py-8 text-center text-sm text-destructive">
            {errorMessage}
          </p>
        ) : !profile ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Volunteer profile is unavailable.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="break-words text-lg font-semibold text-primary">{profile.fullName}</h4>
              <Badge
                variant={profile.accountStatus === 'ACTIVE' ? 'success' : 'secondary'}
                className="px-3 py-1 tracking-wide"
              >
                {profile.accountStatus}
              </Badge>
            </div>

            <section className="space-y-3 border-t border-border pt-3">
              <h5 className="text-sm font-semibold text-primary">General Information</h5>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ProfileField label="Location" value={profile.location} />
                <ProfileField
                  label="Availability"
                  value={profile.isAvailable ? 'Available' : 'Unavailable'}
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Skills</p>
                {profile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills.map((skill) => (
                      <Badge key={skill.id} variant="default">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No skills specified.</p>
                )}
              </div>
            </section>

            <section className="space-y-3 border-t border-border pt-3">
              <h5 className="text-sm font-semibold text-primary">Personal Information</h5>

              {privateProfile ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <ProfileField label="Email" value={privateProfile.email} />
                  <ProfileField label="Phone Number" value={privateProfile.phoneNumber} />
                  <ProfileField
                    label="Date of Birth"
                    value={privateProfile.dateOfBirth?.split('-').reverse().join('-') ?? null}
                  />
                  <ProfileField label="Gender" value={privateProfile.gender} />
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-lg bg-muted p-3">
                  <Lock
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Personal information is only available for volunteers assigned to your upcoming
                    or ongoing events.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </Dialog>
  );
}
