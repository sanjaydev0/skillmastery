import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  BookOpen,
  ExternalLink,
  FileText,
  GitBranch,
  GraduationCap,
  LayoutGrid,
  Library,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Video,
} from 'lucide-react'
import type { Book, Resource, ResourceKind } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { percent } from '../../lib/utils'
import { formatEstimate } from '../../engine/estimates'
import {
  Button,
  EmptyState,
  IconButton,
  ProgressBar,
  ResourceBadge,
} from '../../components/ui/primitives'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { Disclosure, FilterPills, SearchField } from '../../components/ui/Controls'
import { ListGroup, ListRow } from '../../components/ui/List'
import { ResourceFormSheet } from './ResourceFormSheet'
import { BookFormSheet } from './BookFormSheet'

type LibraryTab = 'resources' | 'books'
type KindFilter = 'all' | ResourceKind

const KIND_ICON: Record<ResourceKind, typeof FileText> = {
  docs: FileText,
  curriculum: GraduationCap,
  article: Newspaper,
  video: Video,
  example: LayoutGrid,
}

const KIND_LABEL: Record<ResourceKind, string> = {
  docs: 'Docs',
  curriculum: 'Curriculum',
  article: 'Article',
  video: 'Video',
  example: 'Design example',
}

/**
 * The library is one screen with two grouped lists: resources you read, and
 * canon books you read slowly. Reading status is a word on the right; nothing
 * here is fetched until you press a link.
 */
export function VaultView() {
  const subject = useActiveSubject()
  const books = useAppStore((state) => state.books)
  const cycleResource = useAppStore((state) => state.cycleResource)
  const [tab, setTab] = useState<LibraryTab>('resources')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [query, setQuery] = useState('')
  const [resourceForm, setResourceForm] = useState<Resource | 'new' | null>(null)
  const [bookForm, setBookForm] = useState<Book | 'new' | null>(null)

  const weekNumbers = useMemo(
    () => new Map(subject.weeks.map((week) => [week.id, week.weekNumber])),
    [subject.weeks],
  )

  const resources = subject.resources
  const totalChapters = books.reduce((sum, book) => sum + book.totalChapters, 0)
  const readChapters = books.reduce((sum, book) => sum + Math.min(book.totalChapters, book.currentChapter), 0)
  const canonProgress = totalChapters ? readChapters / totalChapters : 0

  const counts: Record<KindFilter, number> = {
    all: resources.length,
    docs: resources.filter((resource) => resource.kind === 'docs').length,
    curriculum: resources.filter((resource) => resource.kind === 'curriculum').length,
    article: resources.filter((resource) => resource.kind === 'article').length,
    video: resources.filter((resource) => resource.kind === 'video').length,
    example: resources.filter((resource) => resource.kind === 'example').length,
  }

  const filtered = resources.filter((resource) => {
    if (kindFilter !== 'all' && resource.kind !== kindFilter) return false
    if (!query.trim()) return true
    return `${resource.title} ${resource.url} ${resource.tags.join(' ')} ${resource.description ?? ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  })

  return (
    <div>
      <PageHeader
        title="Library"
        meta={`${resources.length} resources, ${books.length} canon books, reference rather than rabbit holes`}
        actions={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => (tab === 'resources' ? setResourceForm('new') : setBookForm('new'))}
          >
            {tab === 'resources' ? 'Add resource' : 'Add book'}
          </Button>
        }
      />
      <p className="muted max-w-[68ch] text-[0.875rem]">
        Curated docs, videos, design examples and books. Saved locally; external links open only when you choose.
      </p>

      <Segmented
        className="mt-4"
        label="Library sections"
        value={tab}
        options={[
          { value: 'resources', label: 'Resources', ariaLabel: `Resources, ${resources.length}` },
          { value: 'books', label: 'Books', ariaLabel: `Books, ${books.length}` },
        ]}
        onChange={(value) => setTab(value as LibraryTab)}
      />

      {tab === 'resources' ? (
        <>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchField
              className="min-w-0 flex-1"
              label="Search resources"
              value={query}
              onChange={setQuery}
              placeholder="Filter the library…"
            />
          </div>
          <FilterPills
            className="mt-3"
            label="Resource kind filters"
            value={kindFilter}
            options={[
              { value: 'all', label: `All (${counts.all})` },
              { value: 'docs', label: `Docs (${counts.docs})` },
              { value: 'curriculum', label: `Curricula (${counts.curriculum})` },
              { value: 'article', label: `Articles (${counts.article})` },
              { value: 'video', label: `Videos (${counts.video})` },
              { value: 'example', label: `Examples (${counts.example})` },
            ]}
            onChange={(value) => setKindFilter(value as KindFilter)}
          />

          {resources.length === 0 ? (
            <div className="group mt-4">
              <EmptyState
                icon={<Library size={17} />}
                title="The library is empty"
                description="Add the official docs for the week, a community curriculum, or a reference article."
                action={
                  <Button variant="soft" icon={<Plus size={14} />} onClick={() => setResourceForm('new')}>
                    Add first resource
                  </Button>
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className="group mt-4">
              <EmptyState compact title="No resources match" description="Clear the filter or search a different term." />
            </div>
          ) : (
            <ListGroup
              className="mt-4"
              header={`${resources.filter((resource) => resource.status === 'done').length} of ${resources.length} finished`}
              label="Resources"
            >
              {filtered.map((resource) => {
                const Icon = KIND_ICON[resource.kind]
                const weekNumber = resource.weekId ? weekNumbers.get(resource.weekId) : undefined
                return (
                  <ListRow
                    key={resource.id}
                    icon={<Icon size={16} aria-hidden />}
                    title={
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="underline-offset-2 hover:underline"
                      >
                        {resource.title}
                      </a>
                    }
                    detail={`${KIND_LABEL[resource.kind]}${weekNumber ? `, week ${weekNumber}` : ''}${
                      resource.description ? `: ${resource.description}` : ''
                    }`}
                    value={resource.estimate ? formatEstimate(resource.estimate) : 'Self-paced'}
                    trailing={
                      <span className="flex flex-none items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => cycleResource(resource.id)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-[var(--radius-chip)] px-1"
                          aria-label={`Status: ${resource.status}. Advance reading status.`}
                          title="Advance reading status"
                        >
                          <ResourceBadge status={resource.status} />
                          <RefreshCw size={11} className="text-t3" aria-hidden />
                        </button>
                        <IconButton label={`Edit ${resource.title}`} onClick={() => setResourceForm(resource)}>
                          <Pencil size={15} />
                        </IconButton>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="icon-btn"
                          aria-label={`Open ${resource.title} in a new tab`}
                          title="Open resource"
                        >
                          <ExternalLink size={15} />
                        </a>
                      </span>
                    }
                  />
                )
              })}
            </ListGroup>
          )}
        </>
      ) : (
        <>
          <div className="group group-pad mt-6 flex items-center gap-2">
            <BookOpen size={15} className="flex-none text-t2" aria-hidden />
            <p className="footnote faint min-w-0 flex-1">
              Explore reading belongs to the person, not the track. A 30-minute suggestion, one chapter at a time.
            </p>
            <span className="num footnote font-semibold">{percent(canonProgress)}%</span>
          </div>

          {books.length === 0 ? (
            <div className="group mt-4">
              <EmptyState
                icon={<BookOpen size={17} />}
                title="No canon books yet"
                description="Add a timeless book and assign it to a week range. It will surface on the week it belongs to."
                action={
                  <Button variant="soft" onClick={() => setBookForm('new')}>
                    Add a book
                  </Button>
                }
              />
            </div>
          ) : (
            <ListGroup className="mt-4" header={`${books.length} books, shared across tracks`} label="The 30-minute canon">
              {books.map((book) => {
                const done = book.totalChapters > 0 && book.currentChapter >= book.totalChapters
                const ratio = book.totalChapters ? book.currentChapter / book.totalChapters : 0
                return (
                  <ListRow
                    key={book.id}
                    icon={<BookOpen size={16} aria-hidden />}
                    title={book.title}
                    detail={`${book.author}, ${book.pillar}`}
                    value={`${book.currentChapter} of ${book.totalChapters}`}
                    trailing={
                      <span className="flex flex-none items-center gap-1.5">
                        <ProgressBar
                          value={ratio}
                          tone={done ? 'good' : 'accent'}
                          className="!h-1.5 w-[56px]"
                          label={`${book.title} reading progress`}
                        />
                        <IconButton label={`Edit ${book.title}`} onClick={() => setBookForm(book)}>
                          <Pencil size={15} />
                        </IconButton>
                      </span>
                    }
                  />
                )
              })}
            </ListGroup>
          )}

          {books.length > 0 ? (
            <p className="footnote faint mt-3 px-1">
              Open a book to set its chapter. Nothing counts a day.
            </p>
          ) : null}
        </>
      )}

      <div className="mt-8">
        <Disclosure title="Publish your work openly">
          <div className="space-y-4">
            <p className="footnote faint">
              Six steps from a local folder to a public repository. Publishing is optional; the course work stays
              yours.
            </p>
            <ol className="list-decimal space-y-2 pl-4 text-[0.875rem] leading-relaxed">
              <li>
                Make the repository public only when the week&apos;s artefact runs. A broken first impression is harder
                to fix than a late one.
              </li>
              <li>
                Write a README with three parts: what it does, how to run it, and one example output. Add a screenshot
                when the artefact has a screen.
              </li>
              <li>
                Choose a licence. MIT is the simple default for a learning project. Read the text before you use it; it
                is a real grant of rights.
              </li>
              <li>
                Check <InlineCode>.gitignore</InlineCode> before the first push. A key, a token or a{' '}
                <InlineCode>.env</InlineCode> file must never enter the history.
              </li>
              <li>
                Open an issue for the next change, then close it from a commit: <InlineCode>Closes #4</InlineCode>. The
                history then shows the reason, not only the diff.
              </li>
              <li>
                Tag the last artefact <InlineCode>v1.0.0</InlineCode> and write release notes: what works, what is
                missing, what you learned.
              </li>
            </ol>
            <div className="rounded-[var(--radius-item)] bg-s2 p-3">
              <p className="text-[0.875rem] font-semibold">Where a first pull request actually lands</p>
              <ul className="mt-1.5 space-y-1.5 text-[0.875rem] leading-relaxed text-t2">
                <li>
                  <InlineCode>flutter/flutter</InlineCode>: documentation, samples and framework tests. A missing
                  example in <InlineCode>docs/</InlineCode> is a real contribution.
                </li>
                <li>
                  <InlineCode>dart-lang/sdk</InlineCode> and <InlineCode>dart-lang/language</InlineCode>: doc fixes and a
                  small test case that shows a confusing error.
                </li>
                <li>
                  <InlineCode>rrousselGit/riverpod</InlineCode>, <InlineCode>rrousselGit/freezed</InlineCode>,{' '}
                  <InlineCode>cfug/dio</InlineCode> and <InlineCode>flutter/packages</InlineCode> (go_router): an issue
                  with a short reproduction is welcome even before a patch.
                </li>
              </ul>
              <p className="footnote faint mt-2 leading-relaxed">
                Milestones: a documentation or sample pull request by Week 6, and a first code pull request by Week 12.
                Both are optional and neither earns progress; the week&apos;s artefact is what the course counts.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-2 border-t border-line pt-3">
              <a
                className="link text-[0.8125rem]"
                href="https://opensource.guide/how-to-contribute/"
                target="_blank"
                rel="noreferrer"
              >
                Open source guide
              </a>
              <a className="link text-[0.8125rem]" href="https://choosealicense.com/" target="_blank" rel="noreferrer">
                Choose a licence
              </a>
              <a
                className="link text-[0.8125rem]"
                href="https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes"
                target="_blank"
                rel="noreferrer"
              >
                Write a README
              </a>
            </div>
          </div>
        </Disclosure>
      </div>

      <div className="group group-pad mt-4 flex items-start gap-2">
        <GitBranch size={15} className="mt-0.5 flex-none text-t3" aria-hidden />
        <p className="footnote faint leading-relaxed">
          Resource metadata, reading status and canon progress are stored in your local backup. External URLs are
          never fetched until you open them.
        </p>
      </div>

      {resourceForm ? (
        <ResourceFormSheet
          resource={resourceForm === 'new' ? undefined : resourceForm}
          onClose={() => setResourceForm(null)}
        />
      ) : null}
      {bookForm ? (
        <BookFormSheet book={bookForm === 'new' ? undefined : bookForm} onClose={() => setBookForm(null)} />
      ) : null}
    </div>
  )
}

function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-s2 px-1 py-0.5 font-mono text-[0.75rem] break-words text-t1">{children}</code>
  )
}
