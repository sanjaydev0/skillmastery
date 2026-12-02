import { useMemo, useState } from 'react'
import { Download, FileJson, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Flashcard } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { relativeDays } from '../../lib/dates'
import { downloadText, fileStamp, slugify, toAnkiCsv, toAnkiTsv } from '../../lib/utils'
import { Button, EmptyState, IconButton } from '../../components/ui/primitives'
import { SearchField } from '../../components/ui/Controls'
import { ListGroup, ListRow } from '../../components/ui/List'
import { CardFormSheet } from './CardFormSheet'
import { ImportCardsSheet } from './ImportCardsSheet'

export function DeckPanel() {
  const subject = useActiveSubject()
  const deleteCard = useAppStore((state) => state.deleteCard)
  const toast = useUiStore((state) => state.toast)
  const [query, setQuery] = useState('')
  const [weekFilter, setWeekFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState<'all' | 'core' | 'mistake'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Flashcard | undefined>()
  const [importOpen, setImportOpen] = useState(false)

  const weekNumbers = useMemo(
    () => new Map(subject.weeks.map((week) => [week.id, week.weekNumber])),
    [subject.weeks],
  )

  const filtered = useMemo(() => {
    const normal = query.trim().toLowerCase()
    return subject.cards.filter((card) => {
      if (weekFilter !== 'all' && card.weekId !== weekFilter) return false
      if (sourceFilter !== 'all' && card.source !== sourceFilter) return false
      if (!normal) return true
      return `${card.front} ${card.back} ${card.tags.join(' ')}`.toLowerCase().includes(normal)
    })
  }, [subject.cards, query, weekFilter, sourceFilter])

  const exportCards = (format: 'tsv' | 'csv') => {
    if (filtered.length === 0) return
    const options = {
      deck: `SkillMastery::${subject.shortName}`,
      concepts: subject.concepts,
      weeks: subject.weeks,
    }
    const content = format === 'tsv' ? toAnkiTsv(filtered, options) : toAnkiCsv(filtered, options)
    downloadText(
      `skillmastery-${slugify(subject.shortName) || 'deck'}-${fileStamp()}.${format}`,
      content,
      format === 'tsv' ? 'text/tab-separated-values' : 'text/csv',
    )
    toast(`Exported ${filtered.length} card${filtered.length === 1 ? '' : 's'} as ${format.toUpperCase()}.`, 'success')
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="meta">Anki-compatible deck</p>
          <p className="muted mt-1 text-[0.875rem]">
            {subject.cards.length} cards, {filtered.length} shown, schedule days 1/3/6/10/weekly
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" icon={<Download size={13} />} onClick={() => exportCards('tsv')} disabled={filtered.length === 0}>
            TSV
          </Button>
          <Button size="sm" variant="outline" icon={<Download size={13} />} onClick={() => exportCards('csv')} disabled={filtered.length === 0}>
            CSV
          </Button>
          <Button size="sm" variant="soft" icon={<FileJson size={13} />} onClick={() => setImportOpen(true)}>
            Import JSON
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<Plus size={13} />}
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            New card
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <SearchField
          className="min-w-0 flex-1"
          label="Search cards"
          value={query}
          onChange={setQuery}
          placeholder="Search fronts, backs and tags…"
        />
        <div className="flex gap-2">
          <select
            className="select !w-auto min-w-[132px]"
            value={weekFilter}
            onChange={(event) => setWeekFilter(event.target.value)}
            aria-label="Filter cards by week"
          >
            <option value="all">All weeks</option>
            {[...subject.weeks]
              .sort((a, b) => a.weekNumber - b.weekNumber)
              .map((week) => (
                <option key={week.id} value={week.id}>
                  Week {week.weekNumber}
                </option>
              ))}
          </select>
          <select
            className="select !w-auto min-w-[122px]"
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value as 'all' | 'core' | 'mistake')}
            aria-label="Filter cards by source"
          >
            <option value="all">All sources</option>
            <option value="core">Core</option>
            <option value="mistake">Mistakes</option>
          </select>
        </div>
      </div>

      {subject.cards.length === 0 ? (
        <div className="group mt-4">
          <EmptyState
            icon={<FileJson size={18} />}
            title="The deck is empty"
            description="Add atomic cards manually, or generate them from a week with the Anki prompt, then import the JSON."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="primary" icon={<Plus size={14} />} onClick={() => setFormOpen(true)}>
                  Add first card
                </Button>
                <Button variant="outline" icon={<FileJson size={14} />} onClick={() => setImportOpen(true)}>
                  Import AI JSON
                </Button>
              </div>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="group mt-4">
          <EmptyState
            compact
            title="No cards match"
            description="Clear the search or filters. The rest of the deck is still here."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('')
                  setWeekFilter('all')
                  setSourceFilter('all')
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <ListGroup className="mt-4" label="The deck">
          {filtered.map((card) => {
            const weekNumber = card.weekId ? weekNumbers.get(card.weekId) : undefined
            return (
              <ListRow
                key={card.id}
                title={card.front}
                detail={`${card.source === 'mistake' ? 'Mistake' : 'Core'}${weekNumber ? `, week ${weekNumber}` : ''}: ${card.back}`}
                value={card.dueAt === 0 ? 'New' : relativeDays(card.dueAt)}
                trailing={
                  <span className="flex flex-none items-center gap-0.5">
                    <IconButton
                      label={`Edit card: ${card.front}`}
                      onClick={() => {
                        setEditing(card)
                        setFormOpen(true)
                      }}
                    >
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton
                      label={`Delete card: ${card.front}`}
                      onClick={() => {
                        if (window.confirm('Delete this card? Review history will be lost.')) {
                          deleteCard(card.id)
                          toast('Card deleted.', 'info')
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </span>
                }
              />
            )
          })}
        </ListGroup>
      )}

      <p className="footnote faint mt-4 text-center">
        Export uses the current filter. Imported cards are new until their first review.
      </p>

      {formOpen ? (
        <CardFormSheet
          card={editing}
          onClose={() => {
            setFormOpen(false)
            setEditing(undefined)
          }}
        />
      ) : null}
      {importOpen ? <ImportCardsSheet onClose={() => setImportOpen(false)} /> : null}
    </div>
  )
}
