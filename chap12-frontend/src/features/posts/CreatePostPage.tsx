import { useActionState } from 'react';
import { Link, useNavigate } from 'react-router';
import { postsApi } from '../../api/endpoints';
import './CreatePostPage.css';

export function CreatePostPage() {
  const navigate = useNavigate();

  const [error, submitAction, isPending] = useActionState(
    async (_prev: string | null, formData: FormData) => {
      const title = formData.get('title') as string;
      const content = formData.get('content') as string;

      try {
        await postsApi.create({ title, content });
        navigate('/profile');
        return null;
      } catch (e) {
        return e instanceof Error ? e.message : 'Failed to create post';
      }
    },
    null
  );

  return (
    <main className="compose-page">
      <div className="compose-content">
        <Link className="compose-back" to="/">
          <span aria-hidden="true">←</span> Back to stories
        </Link>
        <header className="compose-heading">
          <p className="compose-eyebrow">YOUR WRITING</p>
          <h1>Create a story</h1>
          <p>Take your time. You can shape the idea as you go.</p>
        </header>

        <form className="compose-form" action={submitAction}>
          {error && <p className="compose-error" role="alert">{error}</p>}
          <label className="compose-field">
            Story title
            <input
              name="title"
              type="text"
              maxLength={255}
              placeholder="Give your story a thoughtful title"
              required
            />
          </label>
          <label className="compose-field">
            Your story
            <textarea
              name="content"
              placeholder="Start with the idea you can’t stop thinking about..."
              rows={15}
              required
            />
          </label>
          <p className="compose-note">
            New stories are saved as drafts. You can publish them when they’re ready.
          </p>
          <div className="compose-actions">
            <Link className="compose-cancel" to="/">Cancel</Link>
            <button className="compose-submit" type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : 'Save draft'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
