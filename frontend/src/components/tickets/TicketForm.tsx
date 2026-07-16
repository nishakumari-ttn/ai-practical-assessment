import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/ApiError.js';
import { ticketsApi } from '../../api/tickets.js';
import type { TicketPriority, UserSummary } from '../../api/types.js';
import { TICKET_PRIORITIES } from '../../constants/statusTransitions.js';
import { validateRequiredSelection, validateRequiredText } from '../../utils/validation.js';
import { FormErrorSummary, FormField, SelectField, UserSelect } from '../ui/FormFields.js';
import { LoadingIndicator } from '../ui/StateViews.js';

interface TicketFormProps {
  users: UserSummary[];
  usersLoading: boolean;
}

export function TicketForm({ users, usersLoading }: TicketFormProps) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [createdBy, setCreatedBy] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: Record<string, string> = {};
    const titleCheck = validateRequiredText(title, 'Title');
    const descriptionCheck = validateRequiredText(description, 'Description');
    const creatorCheck = validateRequiredSelection(createdBy, 'Creator');

    if (!titleCheck.valid) nextErrors.title = titleCheck.message!;
    if (!descriptionCheck.valid) nextErrors.description = descriptionCheck.message!;
    if (!creatorCheck.valid) nextErrors.createdBy = creatorCheck.message!;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const ticket = await ticketsApi.create({
        title: title.trim(),
        description: description.trim(),
        priority,
        createdBy,
        assignedTo: assignedTo || null,
      });
      navigate(`/tickets/${ticket.id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        setFieldErrors(error.getFieldErrors());
      } else {
        setSubmitError('Failed to create ticket. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (usersLoading) {
    return <LoadingIndicator label="Loading users…" />;
  }

  return (
    <form className="stack-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
      {submitError ? <FormErrorSummary message={submitError} /> : null}

      <FormField id="title" label="Title" error={fieldErrors.title}>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={Boolean(fieldErrors.title)}
        />
      </FormField>

      <FormField id="description" label="Description" error={fieldErrors.description}>
        <textarea
          id="description"
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          aria-invalid={Boolean(fieldErrors.description)}
        />
      </FormField>

      <SelectField
        id="priority"
        label="Priority"
        value={priority}
        onChange={(value) => setPriority(value as TicketPriority)}
        options={TICKET_PRIORITIES.map((value) => ({ value, label: value }))}
      />

      <UserSelect
        id="createdBy"
        label="Created by"
        value={createdBy}
        onChange={setCreatedBy}
        users={users}
        required
        error={fieldErrors.createdBy}
      />

      <UserSelect
        id="assignedTo"
        label="Assigned to"
        value={assignedTo}
        onChange={setAssignedTo}
        users={users}
        allowEmpty
        error={fieldErrors.assignedTo}
      />

      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create ticket'}
        </button>
        <Link to="/tickets" className="button button-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
