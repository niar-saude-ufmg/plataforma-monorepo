import { useEffect, useMemo } from 'react';
import { useController } from 'react-hook-form';
import { useForm } from '../use-form/use-form';
import {
  projectAssignmentSchema,
  type ProjectAssignmentFormValues,
} from './use-project-assignment-form.validators';

const EMPTY_VALUES: ProjectAssignmentFormValues = {
  selectedMemberId: null,
  selfAssignmentConfirmed: false,
};

export function useProjectAssignmentForm({
  mode,
  open,
  projectId,
}: {
  mode: 'select-member' | 'self';
  open: boolean;
  projectId?: number;
}) {
  const schema = useMemo(() => projectAssignmentSchema(mode), [mode]);
  const form = useForm({ schema, defaultValues: EMPTY_VALUES });
  const { control, reset } = form;
  const fields = {
    selectedMemberId: useController({ control, name: 'selectedMemberId' }),
    selfAssignmentConfirmed: useController({ control, name: 'selfAssignmentConfirmed' }),
  };
  useEffect(() => {
    reset(EMPTY_VALUES);
  }, [open, projectId, mode, reset]);
  return { ...form, fields };
}
