import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import type { AttendanceStatus, CreateAttendanceInput } from '../hooks/useAttendance';

interface AttendanceFormProps {
  onCreate: (input: CreateAttendanceInput) => void;
}

export function AttendanceForm({ onCreate }: AttendanceFormProps) {
  const [volunteerName, setVolunteerName] = useState('');
  const [volunteerEmail, setVolunteerEmail] = useState('');
  const [shiftName, setShiftName] = useState('Ca sáng (07:30 - 11:00)');
  const [status, setStatus] = useState<AttendanceStatus>('PENDING');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!volunteerName.trim()) return;

    onCreate({
      volunteerName,
      volunteerEmail,
      shiftName,
      status,
    });

    setVolunteerName('');
    setVolunteerEmail('');
    setStatus('PENDING');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-lg border p-4 md:grid-cols-5"
    >
      <Input
        type="text"
        placeholder="Tên tình nguyện viên *"
        value={volunteerName}
        onChange={(e) => setVolunteerName(e.target.value)}
        required
      />
      <Input
        type="email"
        placeholder="Email"
        value={volunteerEmail}
        onChange={(e) => setVolunteerEmail(e.target.value)}
      />
      <Input
        type="text"
        placeholder="Tên ca làm"
        value={shiftName}
        onChange={(e) => setShiftName(e.target.value)}
      />
      <Select value={status} onValueChange={(val) => setStatus(val as AttendanceStatus)}>
        <SelectTrigger>
          <SelectValue placeholder="Trạng thái" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="PENDING">PENDING</SelectItem>
          <SelectItem value="PRESENT">PRESENT</SelectItem>
          <SelectItem value="ABSENT">ABSENT</SelectItem>
        </SelectContent>
      </Select>
      <Button type="submit">+ Thêm điểm danh</Button>
    </form>
  );
}
