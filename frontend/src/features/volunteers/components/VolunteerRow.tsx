import { Check, Eye, UserMinus, UserPlus } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { TableCell, TableRow } from '@/shared/components/Table';

import type { VolunteerListFieldsFragment } from '@/generated/graphql';

interface VolunteerRowProps {
  volunteer: VolunteerListFieldsFragment;
  rowNumber: number;
  activeTab: 'my' | 'all';
  onView: (id: number) => void;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
  isPending?: boolean;
}

export function VolunteerRow({
  volunteer,
  rowNumber,
  activeTab,
  onView,
  onAdd,
  onRemove,
  isPending = false,
}: VolunteerRowProps) {
  const isActive = volunteer.accountStatus === 'ACTIVE';

  const canAdd = activeTab === 'all' && volunteer.canAddExisting;
  const canRemove = activeTab === 'my' && volunteer.canRemove;
  const isAdded =
    activeTab === 'all' && (volunteer.hasDirectRelationship || volunteer.hasScheduleRelationship);

  const addTooltip = isPending
    ? 'Please wait...'
    : canAdd
      ? 'Add to My Volunteers'
      : !isActive
        ? 'Inactive volunteers cannot be added'
        : 'This volunteer cannot be added';

  const removeTooltip = isPending
    ? 'Please wait...'
    : canRemove
      ? 'Remove from My Volunteers'
      : volunteer.hasScheduleRelationship
        ? 'Cannot remove volunteers with existing schedule assignments'
        : 'This volunteer cannot be removed';

  return (
    <TableRow className="border-b border-border last:border-b-0 hover:bg-muted/50">
      <TableCell className="py-3.5 text-center text-sm text-foreground">{rowNumber}</TableCell>

      <TableCell className="whitespace-nowrap py-3.5 text-sm text-foreground">
        {volunteer.fullName}
      </TableCell>

      <TableCell className="whitespace-nowrap py-3.5 text-sm text-foreground">
        {volunteer.location || 'Not specified'}
      </TableCell>

      <TableCell className="break-words py-3.5 text-sm text-foreground">
        {volunteer.skills.length > 0
          ? volunteer.skills.map((skill) => skill.name).join(', ')
          : 'No skills'}
      </TableCell>

      <TableCell className="py-3.5 text-center">
        <Badge variant={isActive ? 'success' : 'secondary'} className="px-3 py-1 tracking-wide">
          {volunteer.accountStatus}
        </Badge>
      </TableCell>

      <TableCell className="py-3.5">
        <div className="flex items-center justify-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="View volunteer profile"
            aria-label={`View profile of ${volunteer.fullName}`}
            onClick={() => onView(volunteer.id)}
            className="size-8 text-primary hover:bg-muted hover:text-primary"
          >
            <Eye aria-hidden="true" />
          </Button>

          {activeTab === 'all' && !isAdded && (
            <span className="inline-flex" title={addTooltip}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${addTooltip}: ${volunteer.fullName}`}
                disabled={isPending || !canAdd}
                onClick={() => onAdd(volunteer.id)}
                className="size-8 text-primary hover:bg-muted hover:text-primary"
              >
                <UserPlus aria-hidden="true" />
              </Button>
            </span>
          )}

          {isAdded && (
            <span
              className="inline-flex size-8 items-center justify-center"
              title="Already in My Volunteers"
              role="img"
              aria-label="Already in My Volunteers"
            >
              <Check className="size-4" color="#22c55e" aria-hidden="true" />
            </span>
          )}

          {activeTab === 'my' && (
            <span className="inline-flex" title={removeTooltip}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${removeTooltip}: ${volunteer.fullName}`}
                disabled={isPending || !canRemove}
                onClick={() => onRemove(volunteer.id)}
                className="size-8 text-red-500 hover:bg-red-50 hover:text-red-600"
              >
                <UserMinus aria-hidden="true" />
              </Button>
            </span>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
