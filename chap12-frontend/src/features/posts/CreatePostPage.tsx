import { useActionState, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { postsApi } from '../../api/endpoints';
import './CreatePostPage.css';

export function CreatePostPage() {
  const navigate = useNavigate();
  const [categoryNames, setCategoryNames] = useState<string[]>([]);
  const [categoryInput, setCategoryInput] = useState('');
  const [categoryInputError, setCategoryInputError] = useState<string | null>(null);

  const [error, submitAction, isPending] = useActionState(
    async (_prev: string | null, formData: FormData) => {
      const title = formData.get('title') as string;
      const content = formData.get('content') as string;
      const submittedCategories = [
        String(formData.get('categoryNames') ?? ''),
        String(formData.get('pendingCategory') ?? ''),
      ]
        .flatMap((value) => value.split(','))
        .map((name) => name.trim())
        .filter(Boolean);
      const categoryMap = new Map(
        submittedCategories.map((name) => [name.toLocaleLowerCase(), name])
      );
      const categories = Array.from(categoryMap.values());

      if (categories.length > 10) {
        return 'Add no more than 10 tags to a story.';
      }
      if (categories.some((name) => name.length > 100)) {
        return 'Tags must be 100 characters or fewer.';
      }

      try {
        await postsApi.create({ title, content, categoryNames: categories });
        navigate('/profile');
        return null;
      } catch (e) {
        return e instanceof Error ? e.message : 'Failed to create post';
      }
    },
    null
  );

  function addCategories() {
    const newCategories = categoryInput
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
    const categoryMap = new Map(
      [...categoryNames, ...newCategories]
        .map((name) => [name.toLocaleLowerCase(), name] as const)
    );
    const merged = Array.from(categoryMap.values());

    if (newCategories.some((name) => name.length > 100)) {
      setCategoryInputError('Tags must be 100 characters or fewer.');
      return;
    }
    if (merged.length > 10) {
      setCategoryInputError('Add no more than 10 tags to a story.');
      return;
    }

    setCategoryNames(merged);
    setCategoryInput('');
    setCategoryInputError(null);
  }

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
          <div className="compose-field">
            <label htmlFor="story-tags">Tags <span className="compose-optional">Optional</span></label>
            <div className="compose-tag-entry">
              <input
                id="story-tags"
                name="pendingCategory"
                type="text"
                value={categoryInput}
                placeholder="Add a topic, e.g. TypeScript"
                onChange={(event) => {
                  setCategoryInput(event.target.value);
                  setCategoryInputError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ',') {
                    event.preventDefault();
                    addCategories();
                  }
                }}
              />
              <button type="button" onClick={addCategories}>Add tag</button>
            </div>
            <input type="hidden" name="categoryNames" value={categoryNames.join(',')} />
            {categoryInputError && (
              <p className="compose-tag-error" role="alert">{categoryInputError}</p>
            )}
            {categoryNames.length > 0 && (
              <div className="compose-tag-list" aria-label="Added tags">
                {categoryNames.map((name) => (
                  <span className="compose-tag" key={name}>
                    {name}
                    <button
                      type="button"
                      aria-label={`Remove ${name} tag`}
                      onClick={() => setCategoryNames((current) =>
                        current.filter((category) => category !== name)
                      )}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="compose-tag-help">Add up to 10 tags to help readers find your story.</p>
          </div>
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
