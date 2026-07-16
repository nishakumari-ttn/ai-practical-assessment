import { useEffect, useState } from 'react';
import { ApiError } from '../../api/ApiError.js';
import { ticketsApi } from '../../api/tickets.js';
import type { TicketDetail, TicketPriority, TicketStatus, UserSummary } from '../../api/types.js';
import { TICKET_PRIORITIES, getAllowedNextStatuses, isTerminalStatus } from '../../constants/statusTransitions.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { validateRequiredText } from '../../utils/validation.js';
import { PriorityBadge, StatusBadge } from '../ui/Badges.js';
import { FormErrorSummary, FormField, SelectField, UserSelect } from '../ui/FormFields.js';

interface TicketEditFormProps {
  ticket: TicketDetail;
  users: UserSummary[];
  onUpdated: () => void;
}

export function TicketEditForm({ ticket, users, onUpdated }: TicketEditFormProps) {
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description);
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [assignedTo, setAssignedTo] = useState(ticket.assignedTo?.id ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTitle(ticket.title);
    setDescription(ticket.description);
    setPriority(ticket.priority);
    setAssignedTo(ticket.assignedTo?.id ?? '');
    setFieldErrors({});
    setSubmitError(null);
  }, [ticket]);

  async function handleSaveFields(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: Record<string, string> = {};
    const titleCheck = validateRequiredText(title, 'Title');
    const descriptionCheck = validateRequiredText(description, 'Description');
    if (!titleCheck.valid) nextErrors.title = titleCheck.message!;
    if (!descriptionCheck.valid) nextErrors.description = descriptionCheck.message!;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      await ticketsApi.update(ticket.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        assignedTo: assignedTo || null,
      });
      onUpdated();
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        setFieldErrors(error.getFieldErrors());
      } else {
        setSubmitError('Failed to update ticket.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel">
      <h2>Edit ticket</h2>
      <form className="stack-form" onSubmit={(event) => void handleSaveFields(event)} noValidate>
        {submitError ? <FormErrorSummary message={submitError} /> : null}

        <FormField id="edit-title" label="Title" error={fieldErrors.title}>
          <input id="edit-title" type="text" value={title} onChange={(event) => setTitle(event.target.value)} />
        </FormField>

        <FormField id="edit-description" label="Description" error={fieldErrors.description}>
          <textarea
            id="edit-description"
            rows={5}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>

        <SelectField
          id="edit-priority"
          label="Priority"
          value={priority}
          onChange={(value) => setPriority(value as TicketPriority)}
          options={TICKET_PRIORITIES.map((value) => ({ value, label: value }))}
        />

        <UserSelect
          id="edit-assignedTo"
          label="Assigned to"
          value={assignedTo}
          onChange={setAssignedTo}
          users={users}
          allowEmpty
          error={fieldErrors.assignedTo}
        />

        <button type="submit" className="button button-primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </section>
  );
}

interface StatusTransitionPanelProps {
  ticket: TicketDetail;
  onUpdated: () => void;
}

export function StatusTransitionPanel({ ticket, onUpdated }: StatusTransitionPanelProps) {
  const allowed = getAllowedNextStatuses(ticket.status);
  const [nextStatus, setNextStatus] = useState<TicketStatus | ''>(allowed[0] ?? '');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setNextStatus(getAllowedNextStatuses(ticket.status)[0] ?? '');
    setSubmitError(null);
  }, [ticket.status]);

  if (isTerminalStatus(ticket.status)) {
    return (
      <section className="panel">
        <h2>Status</h2>
        <p className="terminal-notice">
          This ticket is <StatusBadge status={ticket.status} /> — no further status changes are allowed.
        </p>
      </section>
    );
  }

  async function handleStatusUpdate(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!nextStatus) {
      return;
    }

    setSubmitError(null);
    setSubmitting(true);

    try {
      await ticketsApi.update(ticket.id, { status: nextStatus });
      onUpdated();
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        onUpdated();
      } else {
        setSubmitError('Failed to update status.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel">
      <h2>Status transition</h2>
      <p>
        Current status: <StatusBadge status={ticket.status} />
      </p>

      <form className="stack-form inline-form" onSubmit={(event) => void handleStatusUpdate(event)}>
        {submitError ? <FormErrorSummary message={submitError} /> : null}

        <SelectField
          id="next-status"
          label="Next status"
          value={nextStatus}
          onChange={(value) => setNextStatus(value as TicketStatus)}
          options={allowed.map((status) => ({ value: status, label: status }))}
        />

        <button type="submit" className="button button-primary" disabled={submitting || !nextStatus}>
          {submitting ? 'Updating…' : 'Update status'}
        </button>
      </form>
    </section>
  );
}

export function TicketMetaGrid({ ticket }: { ticket: TicketDetail }) {
  return (
    <section className="panel meta-grid">
      <div>
        <span className="meta-label">Status</span>
        <StatusBadge status={ticket.status} />
      </div>
      <div>
        <span className="meta-label">Priority</span>
        <PriorityBadge priority={ticket.priority} />
      </div>
      <div>
        <span className="meta-label">Created by</span>
        <span>{ticket.createdBy.name}</span>
      </div>
      <div>
        <span className="meta-label">Assigned to</span>
        <span>{ticket.assignedTo?.name ?? 'Unassigned'}</span>
      </div>
      <div>
        <span className="meta-label">Created</span>
        <span>{formatDateTime(ticket.createdAt)}</span>
      </div>
      <div>
        <span className="meta-label">Updated</span>
        <span>{formatDateTime(ticket.updatedAt)}</span>
      </div>
    </section>
  );
}
