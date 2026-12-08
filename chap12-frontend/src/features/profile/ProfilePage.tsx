import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { postsApi, usersApi } from '../../api/endpoints';
import { useAppDispatch } from '../../store/hooks';
import { updateUserDetails } from '../auth/authSlice';
import type { Category, UserProfile } from '../../types';
import './ProfilePage.css';

type ProfileForm = {
  username: string;
  email: string;
  bio: string;
  avatar: string;
};

type PostFilter = 'all' | 'published' | 'drafts';

function getInitials(username: string): string {
  return username.trim().slice(0, 2).toUpperCase() || '?';
}

function formatDate(value?: string): string {
  if (!value) return 'Recently';
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function ProfileAvatar({ username, avatar }: { username: string; avatar: string | null }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (avatar && !imageFailed) {
    return (
      <img
        className="profile-avatar"
        src={avatar}
        alt={`${username}'s avatar`}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <span className="profile-avatar profile-avatar-fallback" aria-hidden="true">
      {getInitials(username)}
    </span>
  );
}

function PostTagsEditor({
  postId,
  categories,
  onCategoriesChange,
}: {
  postId: number;
  categories: Category[];
  onCategoriesChange: (categories: Category[]) => void;
}) {
  const [input, setInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addTags(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newNames = Array.from(new Map(
      input.split(',')
        .map((name) => name.trim())
        .filter((name) => name && !categories.some(
          (category) => category.name.toLocaleLowerCase() === name.toLocaleLowerCase()
        ))
        .map((name) => [name.toLocaleLowerCase(), name] as const)
    ).values());

    if (newNames.length === 0) {
      setInput('');
      return;
    }
    if (newNames.some((name) => name.length > 100)) {
      setError('Tags must be 100 characters or fewer.');
      return;
    }
    if (categories.length + newNames.length > 10) {
      setError('A story can have no more than 10 tags.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const updated = await postsApi.addCategories(String(postId), newNames);
      onCategoriesChange(updated.categories ?? []);
      setInput('');
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not add tags.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeTag(categoryName: string) {
    setIsSaving(true);
    setError(null);
    try {
      const updated = await postsApi.removeCategory(String(postId), categoryName);
      onCategoriesChange(updated.categories ?? []);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not remove this tag.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="profile-tag-editor">
      <div className="profile-post-tags">
        {categories.length
          ? categories.map((category) => (
            <span className="profile-tag-chip" key={category.id}>
              {category.name}
              <button
                type="button"
                aria-label={`Remove ${category.name} tag`}
                disabled={isSaving}
                onClick={() => removeTag(category.name)}
              >
                ×
              </button>
            </span>
          ))
          : <span className="profile-no-tags">No tags yet</span>}
      </div>
      <form className="profile-tag-add" onSubmit={addTags}>
        <input
          aria-label="Add tags"
          value={input}
          maxLength={500}
          placeholder="Add tags, separated by commas"
          onChange={(event) => {
            setInput(event.target.value);
            setError(null);
          }}
        />
        <button type="submit" disabled={isSaving || !input.trim()}>
          {isSaving ? 'Saving...' : 'Add'}
        </button>
      </form>
      {error && <p className="profile-tag-error" role="alert">{error}</p>}
    </div>
  );
}

export function ProfilePage() {
  const dispatch = useAppDispatch();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    username: '',
    email: '',
    bio: '',
    avatar: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [postFilter, setPostFilter] = useState<PostFilter>('all');
  const [publishingPostId, setPublishingPostId] = useState<number | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    usersApi.getProfile()
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setForm({
          username: result.username,
          email: result.email,
          bio: result.profile?.bio ?? '',
          avatar: result.profile?.avatar ?? '',
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof Error ? error.message : 'Could not load your profile.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function retryLoadingProfile() {
    setIsLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  function updatePostCategories(postId: number, categories: Category[]) {
    setProfile((current) => current
      ? {
        ...current,
        posts: current.posts.map((post) => post.id === postId
          ? { ...post, categories }
          : post),
      }
      : current);
  }

  function startEditing() {
    if (!profile) return;
    setForm({
      username: profile.username,
      email: profile.email,
      bio: profile.profile?.bio ?? '',
      avatar: profile.profile?.avatar ?? '',
    });
    setFeedback(null);
    setSaveError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setSaveError(null);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setFeedback(null);

    try {
      const updated = await usersApi.updateProfile({
        username: form.username.trim(),
        email: form.email.trim(),
        bio: form.bio.trim(),
        avatar: form.avatar.trim() || null,
      });
      setProfile((current) => current ? { ...current, ...updated } : current);
      setForm((current) => ({
        ...current,
        username: updated.username,
        email: updated.email,
        bio: updated.profile?.bio ?? '',
        avatar: updated.profile?.avatar ?? '',
      }));
      dispatch(updateUserDetails({
        username: updated.username,
        email: updated.email,
      }));
      setIsEditing(false);
      setFeedback('Your profile has been saved.');
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Could not save your profile.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function publishPost(postId: number) {
    setPublishingPostId(postId);
    setPublishError(null);
    setFeedback(null);

    try {
      const publishedPost = await postsApi.publish(String(postId));
      setProfile((current) => current
        ? {
          ...current,
          posts: current.posts.map((post) => post.id === postId
            ? { ...post, ...publishedPost, published: true }
            : post),
        }
        : current);
      setPostFilter('published');
      setFeedback('Your story is published and now visible in the public feed.');
    } catch (error) {
      setPublishError(
        error instanceof Error ? error.message : 'Could not publish this story.'
      );
    } finally {
      setPublishingPostId(null);
    }
  }

  if (isLoading) {
    return <main className="profile-page"><p className="profile-status">Loading your profile...</p></main>;
  }

  if (loadError || !profile) {
    return (
      <main className="profile-page">
        <section className="profile-message" role="alert">
          <h1>Your profile isn’t available</h1>
          <p>{loadError ?? 'Could not load your profile.'}</p>
          <button type="button" onClick={retryLoadingProfile}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  const visiblePosts = profile.posts.filter((post) => {
    if (postFilter === 'published') return post.published;
    if (postFilter === 'drafts') return !post.published;
    return true;
  });

  return (
    <main className="profile-page">
      <div className="profile-content">
        <section className="profile-hero">
          <ProfileAvatar
            key={profile.profile?.avatar ?? 'no-avatar'}
            username={profile.username}
            avatar={profile.profile?.avatar ?? null}
          />
          <div className="profile-identity">
            <p className="profile-eyebrow">YOUR SPACE</p>
            <h1>{profile.username}</h1>
            <p className="profile-bio">
              {profile.profile?.bio || 'Add a short bio to tell readers a little about yourself.'}
            </p>
            <div className="profile-meta">
              <span>{profile.email}</span>
              {profile.createdAt && <span>Member since {formatDate(profile.createdAt)}</span>}
            </div>
          </div>
          <button className="profile-edit-button" type="button" onClick={startEditing}>
            Edit profile
          </button>
        </section>

        {feedback && <p className="profile-feedback" role="status">{feedback}</p>}

        {isEditing && (
          <section className="profile-edit-panel">
            <div className="profile-section-heading">
              <div>
                <p className="profile-eyebrow">ACCOUNT DETAILS</p>
                <h2>Edit your profile</h2>
              </div>
            </div>
            <form className="profile-form" onSubmit={saveProfile}>
              {saveError && <p className="profile-error" role="alert">{saveError}</p>}
              <div className="profile-form-row">
                <label>
                  Username
                  <input
                    autoComplete="username"
                    required
                    value={form.username}
                    onChange={(event) => setForm({ ...form, username: event.target.value })}
                  />
                </label>
                <label>
                  Email address
                  <input
                    autoComplete="email"
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </label>
              </div>
              <label>
                Short bio
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.bio}
                  onChange={(event) => setForm({ ...form, bio: event.target.value })}
                  placeholder="What would you like readers to know about you?"
                />
              </label>
              <label>
                Avatar image URL
                <input
                  type="url"
                  value={form.avatar}
                  onChange={(event) => setForm({ ...form, avatar: event.target.value })}
                  placeholder="https://example.com/your-photo.jpg"
                />
              </label>
              <p className="profile-form-note">Use a public image URL. Image uploads aren’t supported yet.</p>
              <div className="profile-form-actions">
                <button
                  className="profile-cancel-button"
                  type="button"
                  disabled={isSaving}
                  onClick={cancelEditing}
                >
                  Cancel
                </button>
                <button className="profile-save-button" type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="profile-stories">
          <div className="profile-section-heading">
            <div>
              <p className="profile-eyebrow">YOUR WRITING</p>
              <h2>Your stories <span>{profile.posts.length}</span></h2>
            </div>
            <Link className="profile-create-link" to="/posts/new">Write a story <span aria-hidden="true">＋</span></Link>
          </div>

          <div className="profile-post-filters" aria-label="Filter your stories">
            {([
              ['all', 'All stories'],
              ['published', 'Published'],
              ['drafts', 'Drafts'],
            ] as const).map(([filter, label]) => (
              <button
                key={filter}
                type="button"
                aria-pressed={postFilter === filter}
                className={postFilter === filter ? 'profile-filter active' : 'profile-filter'}
                onClick={() => setPostFilter(filter)}
              >
                {label}
              </button>
            ))}
          </div>

          {publishError && <p className="profile-error" role="alert">{publishError}</p>}

          {visiblePosts.length ? (
            <div className="profile-post-list">
              {visiblePosts.map((post) => (
                <article className="profile-post-card" key={post.id}>
                  <div className="profile-post-copy">
                    <div className="profile-post-labels">
                      <span className={post.published ? 'post-status published' : 'post-status draft'}>
                        {post.published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <h3>{post.title}</h3>
                    <p>{post.summary || post.content?.slice(0, 180) || 'No story preview yet.'}</p>
                    <small>Updated {formatDate(post.updatedAt ?? post.createdAt)}</small>
                    <PostTagsEditor
                      postId={post.id}
                      categories={post.categories ?? []}
                      onCategoriesChange={(categories) =>
                        updatePostCategories(post.id, categories)
                      }
                    />
                    {!post.published && (
                      <div className="profile-post-actions">
                        <button
                          className="profile-publish-button"
                          type="button"
                          disabled={publishingPostId !== null}
                          onClick={() => publishPost(post.id)}
                        >
                          {publishingPostId === post.id ? 'Publishing...' : 'Publish'}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="profile-empty">
              <span aria-hidden="true">✳</span>
              <h3>{profile.posts.length ? 'Nothing in this view yet' : 'Your first story starts here'}</h3>
              <p>
                {profile.posts.length
                  ? 'Try another filter to see more of your writing.'
                  : 'Share an idea, a discovery, or something you’ve been thinking about.'}
              </p>
              {profile.posts.length === 0 && (
                <Link className="profile-create-link" to="/posts/new">Write your first story</Link>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
