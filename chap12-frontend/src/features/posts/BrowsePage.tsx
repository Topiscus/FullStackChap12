import { useEffect, useState } from 'react';
import type { Category, Post } from '../../types';
import { postsApi } from '../../api/endpoints';
import './BrowsePage.css';

const allStoriesCategory = 'All stories';
const pageSize = 6;

function getReadTime(content: string | null): string {
  const wordCount = content?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  return `${Math.max(1, Math.ceil(wordCount / 200))} min read`;
}

function formatDate(value?: string): string {
  if (!value) return 'Recently';
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getColor(postId: number): string {
  return ['lavender', 'peach', 'mint', 'blue'][postId % 4];
}

export function BrowsePage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      setIsLoading(true);
      setError(null);
      postsApi.getAll({
        search: query.trim() || undefined,
        published: true,
        category: activeCategory ?? undefined,
        page,
        limit: pageSize,
      }).then((result) => {
        if (!active) return;
        setPosts(result.data);
        setCategories(result.categories);
        setTotal(result.meta.total);
        setTotalPages(Math.max(1, result.meta.totalPages));
      }).catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Could not load stories.'
        );
      }).finally(() => {
        if (active) setIsLoading(false);
      });
    }, query ? 250 : 0);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [activeCategory, page, query, reloadKey]);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);
    setSelectedPost(null);
  }

  function updateCategory(category: string | null) {
    setActiveCategory(category);
    setPage(1);
    setSelectedPost(null);
  }

  return (
    <main className="browse-page">
      <section className="browse-intro" id="about">
        <p className="browse-eyebrow">IDEAS WORTH YOUR TIME</p>
        <h1>{selectedPost ? 'A little room to think.' : 'Stories for curious minds.'}</h1>
        <p className="browse-subtitle">
          {selectedPost
            ? 'Thoughtful reads from people who see things a little differently.'
            : 'Fresh perspectives on technology, design, and the things in between.'}
        </p>
      </section>

      {selectedPost ? (
        <article className="story-detail">
          <button
            className="back-to-stories"
            type="button"
            onClick={() => setSelectedPost(null)}
          >
            <span aria-hidden="true">←</span> All stories
          </button>
          <div className={`detail-art art-${getColor(selectedPost.id)}`}>
            <div className="detail-art-labels">
              {selectedPost.categories?.length
                ? selectedPost.categories.map((category) => (
                  <span key={category.id}>{category.name}</span>
                ))
                : <span>Uncategorized</span>}
            </div>
            <span className="detail-art-mark" aria-hidden="true">✳</span>
          </div>
          <div className="detail-copy">
            <p className="story-category">
              {selectedPost.categories?.map((category) => category.name).join(' · ')
                || 'UNCATEGORIZED'}
            </p>
            <h2>{selectedPost.title}</h2>
            <div className="story-byline">
              <span className={`author-avatar avatar-${getColor(selectedPost.id)}`}>
                {(selectedPost.author?.username ?? 'A').slice(0, 2).toUpperCase()}
              </span>
              <span>
                <strong>{selectedPost.author?.username ?? 'Community author'}</strong>
                <small>
                  {formatDate(selectedPost.createdAt)} · {getReadTime(selectedPost.content)}
                </small>
              </span>
            </div>
            {selectedPost.summary && (
              <p className="detail-lede">{selectedPost.summary}</p>
            )}
            <p>{selectedPost.content || 'This story does not have any content yet.'}</p>
          </div>
        </article>
      ) : (
        <section className="story-browser" id="stories">
          <div className="browse-tools">
            <label className="story-search">
              <span aria-hidden="true">⌕</span>
              <span className="visually-hidden">Search stories</span>
              <input
                type="search"
                placeholder="Search titles, text, or tags..."
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
              />
              <kbd>⌘ K</kbd>
            </label>
            <div className="category-list" aria-label="Filter by topic">
              {[
                { id: 'all', label: allStoriesCategory, value: null },
                ...categories.map((category) => ({
                  id: String(category.id),
                  label: category.name,
                  value: category.name,
                })),
              ].map((category) => (
                <button
                  className={activeCategory === category.value ? 'category-chip active' : 'category-chip'}
                  key={category.id}
                  type="button"
                  aria-pressed={activeCategory === category.value}
                  onClick={() => updateCategory(category.value)}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          <div className="stories-heading">
            <div>
              <p className="browse-eyebrow">THE LATEST</p>
              <h2>Explore stories</h2>
            </div>
            <span>{total} {total === 1 ? 'story' : 'stories'}</span>
          </div>

          {error ? (
            <div className="no-stories" role="alert">
              <h3>Stories aren’t available right now</h3>
              <p>{error}</p>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </div>
          ) : isLoading ? (
            <p className="browse-status" role="status">Finding good reads...</p>
          ) : posts.length ? (
            <div className="story-grid">
              {posts.map((post, index) => {
                const color = getColor(post.id);
                const summary = post.summary || post.content?.slice(0, 150) || '';
                return (
                  <button
                    className={`story-card ${index === 0 && page === 1 ? 'featured-story' : ''}`}
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedPost(post)}
                  >
                    <div className={`story-art art-${color}`}>
                      <div className="story-art-labels">
                        {post.categories?.length
                          ? post.categories.map((category) => (
                            <span key={category.id}>{category.name}</span>
                          ))
                          : <span>Uncategorized</span>}
                      </div>
                      <span className="story-art-mark" aria-hidden="true">✳</span>
                    </div>
                    <div className="story-card-copy">
                      <p className="story-category">LATEST STORY</p>
                      <h3>{post.title}</h3>
                      <p className="story-summary">{summary}</p>
                      <div className="story-byline">
                        <span className={`author-avatar avatar-${color}`}>
                          {(post.author?.username ?? 'A').slice(0, 2).toUpperCase()}
                        </span>
                        <span>
                          <strong>{post.author?.username ?? 'Community author'}</strong>
                          <small>
                            {formatDate(post.createdAt)} · {getReadTime(post.content)}
                          </small>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="no-stories">
              <span aria-hidden="true">⌕</span>
              <h3>No stories found</h3>
              <p>Try a different search or choose another topic.</p>
              {(query || activeCategory !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    updateQuery('');
                    updateCategory(null);
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {!error && totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}

      <footer className="site-footer">
        <span aria-hidden="true">✳</span>
        <span>A quiet corner of the internet for good ideas.</span>
      </footer>
    </main>
  );
}
