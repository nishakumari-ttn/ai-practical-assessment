import { useState } from 'react';
import { ApiError } from '../../api/ApiError.js';
import { commentsApi } from '../../api/comments.js';
import type { CommentResponse, UserSummary } from '../../api/types.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { validateRequiredSelection, validateRequiredText } from '../../utils/validation.js';
import { FormErrorSummary, FormField, UserSelect } from '../ui/FormFields.js';
import { EmptyState } from '../ui/StateViews.js';

export function CommentList({ comments }: { comments: CommentResponse[] }) {
  if (comments.length === 0) {
    return <EmptyState title="No comments yet" message="Be the first to add a comment on this ticket." />;
  }

  return (
    <ul className="comment-list">
      {comments.map((comment) => (
        <li key={comment.id} className="comment-item">
          <div className="comment-meta">
            <strong>{comment.createdBy.name}</strong>
            <span>{formatDateTime(comment.createdAt)}</span>
          </div>
          <p>{comment.message}</p>
        </li>
      ))}
    </ul>
  );
}

interface CommentFormProps {
  ticketId: string;
  users: UserSummary[];
  onCreated: () => void;
}

export function CommentForm({ ticketId, users, onCreated }: CommentFormProps) {
  const [message, setMessage] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: Record<string, string> = {};
    const messageCheck = validateRequiredText(message, 'Message');
    const authorCheck = validateRequiredSelection(createdBy, 'Author');
    if (!messageCheck.valid) nextErrors.message = messageCheck.message!;
    if (!authorCheck.valid) nextErrors.createdBy = authorCheck.message!;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      await commentsApi.create(ticketId, {
        message: message.trim(),
        createdBy,
      });
      setMessage('');
      onCreated();
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        setFieldErrors(error.getFieldErrors());
      } else {
        setSubmitError('Failed to add comment.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="stack-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <h3>Add comment</h3>
      {submitError ? <FormErrorSummary message={submitError} /> : null}

      <FormField id="comment-message" label="Message" error={fieldErrors.message}>
        <textarea
          id="comment-message"
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </FormField>

      <UserSelect
        id="comment-createdBy"
        label="Author"
        value={createdBy}
        onChange={setCreatedBy}
        users={users}
        required
        error={fieldErrors.createdBy}
      />

      <button type="submit" className="button button-primary" disabled={submitting}>
        {submitting ? 'Posting…' : 'Post comment'}
      </button>
    </form>
  );
}
