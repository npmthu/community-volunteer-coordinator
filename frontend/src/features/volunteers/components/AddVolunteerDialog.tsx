import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/shared/components/Button';
import { Checkbox } from '@/shared/components/Checkbox';
import { Dialog } from '@/shared/components/Dialog';
import { Input } from '@/shared/components/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import { useGetSkillsQuery } from '@/generated/graphql';

const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER'] as const;

const volunteerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required.')
    .max(100, 'Full name must not exceed 100 characters.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(254, 'Email must not exceed 254 characters.'),
  phoneNumber: z.string().trim().max(20, 'Phone number must not exceed 20 characters.'),
  dateOfBirth: z
    .string()
    .refine(
      (value) =>
        !value ||
        (z.iso.date().safeParse(value).success && value <= new Date().toISOString().slice(0, 10)),
      'Date of birth must be a valid date and cannot be in the future.',
    ),
  gender: z.union([z.enum(GENDER_OPTIONS), z.literal('')]),
  location: z.string().trim().max(150, 'Location must not exceed 150 characters.'),
  skillIds: z.array(z.number().int().positive()),
});

export type VolunteerFormValues = z.infer<typeof volunteerSchema>;

const DEFAULT_VALUES: VolunteerFormValues = {
  fullName: '',
  email: '',
  phoneNumber: '',
  dateOfBirth: '',
  gender: '',
  location: '',
  skillIds: [],
};

interface AddVolunteerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (values: VolunteerFormValues) => Promise<void>;
  isPending?: boolean;
}

export function AddVolunteerDialog({
  isOpen,
  onClose,
  onSubmit,
  isPending = false,
}: AddVolunteerDialogProps) {
  const { data, loading, error } = useGetSkillsQuery({
    skip: !isOpen,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VolunteerFormValues>({
    resolver: zodResolver(volunteerSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const isBusy = isPending || isSubmitting;

  function handleClose() {
    if (isBusy) return;
    reset();
    onClose();
  }

  const inputClassName = 'h-10 rounded-lg shadow-none';

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Volunteer"
      className="max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl p-5"
      closeOnOutsideClick={!isBusy}
    >
      <form
        noValidate
        className="space-y-3"
        onSubmit={handleSubmit(async (values) => {
          if (!onSubmit || isBusy) return;

          try {
            await onSubmit(values);
            reset();
            onClose();
          } catch (error) {
            setError('root.server', {
              type: 'server',
              message:
                error instanceof Error
                  ? error.message
                  : 'Unable to create volunteer. Please try again.',
            });
          }
        })}
      >
        <p className="text-xs text-slate-500">Create a new volunteer account.</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="volunteer-full-name" className="text-sm font-medium">
              Full Name *
            </label>
            <Input
              id="volunteer-full-name"
              placeholder="Enter full name"
              className={inputClassName}
              error={!!errors.fullName}
              disabled={isBusy}
              {...register('fullName')}
            />
            {errors.fullName && <p className="text-xs text-red-600">{errors.fullName.message}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="volunteer-email" className="text-sm font-medium">
              Email *
            </label>
            <Input
              id="volunteer-email"
              type="email"
              placeholder="Enter email address"
              className={inputClassName}
              error={!!errors.email}
              disabled={isBusy}
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="volunteer-phone" className="text-sm font-medium">
              Phone Number
            </label>
            <Input
              id="volunteer-phone"
              type="tel"
              placeholder="Enter phone number"
              className={inputClassName}
              error={!!errors.phoneNumber}
              disabled={isBusy}
              {...register('phoneNumber')}
            />
            {errors.phoneNumber && (
              <p className="text-xs text-red-600">{errors.phoneNumber.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="volunteer-dob" className="text-sm font-medium">
              Date of Birth
            </label>
            <Input
              id="volunteer-dob"
              type="date"
              className={inputClassName}
              error={!!errors.dateOfBirth}
              disabled={isBusy}
              {...register('dateOfBirth')}
            />
            {errors.dateOfBirth && (
              <p className="text-xs text-red-600">{errors.dateOfBirth.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="volunteer-gender" className="text-sm font-medium">
              Gender
            </label>
            <Controller
              name="gender"
              control={control}
              render={({ field }) => (
                <Select
                  disabled={isBusy}
                  value={field.value || 'NONE'}
                  onValueChange={(value) => field.onChange(value === 'NONE' ? '' : value)}
                >
                  <SelectTrigger id="volunteer-gender" className={inputClassName}>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Not specified</SelectItem>
                    {GENDER_OPTIONS.map((gender) => (
                      <SelectItem key={gender} value={gender}>
                        {gender.charAt(0) + gender.slice(1).toLowerCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="volunteer-location" className="text-sm font-medium">
              Location
            </label>
            <Input
              id="volunteer-location"
              placeholder="Enter location"
              className={inputClassName}
              error={!!errors.location}
              disabled={isBusy}
              {...register('location')}
            />
            {errors.location && <p className="text-xs text-red-600">{errors.location.message}</p>}
          </div>
        </div>

        <fieldset className="space-y-1">
          <legend className="text-sm font-medium">Skills</legend>

          <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 p-3">
            {loading ? (
              <p className="text-xs text-slate-500">Loading skills...</p>
            ) : error ? (
              <p role="alert" className="text-xs text-red-600">
                Unable to load skills.
              </p>
            ) : (
              <Controller
                name="skillIds"
                control={control}
                render={({ field }) => (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(data?.skills ?? []).map((skill) => (
                      <Checkbox
                        key={skill.id}
                        label={skill.name}
                        disabled={isBusy}
                        checked={field.value.includes(skill.id)}
                        onChange={(event) =>
                          field.onChange(
                            event.target.checked
                              ? [...field.value, skill.id]
                              : field.value.filter((id) => id !== skill.id),
                          )
                        }
                      />
                    ))}
                  </div>
                )}
              />
            )}
          </div>
        </fieldset>

        {errors.root?.server?.message && (
          <p role="alert" className="text-sm text-red-600">
            {errors.root.server.message}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isBusy}
            className="rounded-full"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={!onSubmit || isBusy}
            className="rounded-full bg-[#365b35] px-6 text-white hover:bg-[#29472a]"
          >
            {isBusy ? 'Creating...' : 'Create Volunteer'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
