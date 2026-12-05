import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { weekThursday } from '@/lib/week'

type VoteOption = 'yes' | 'no' | 'could-be-convinced'

interface Vote {
  name: string
  option: VoteOption
  timestamp: Date
}

interface WeekData {
  weekStart: Date
  votes: Vote[]
}

interface VoteHistoryProps {
  weekHistory: WeekData[]
  // False until the first response, so the empty state is never a guess.
  loaded: boolean
}

const voteConfig = {
  yes: {
    emoji: '🔥',
    color: 'bg-primary/10 text-primary border-primary/20'
  },
  no: {
    emoji: '🏠',
    color: 'bg-secondary/10 text-secondary border-secondary/20'
  },
  'could-be-convinced': {
    emoji: '👥',
    color: 'bg-accent/10 text-accent border-accent/20'
  }
}

export function VoteHistory({ weekHistory, loaded }: VoteHistoryProps) {
  // Each week is named by the Thursday its votes were for.
  const formatWeek = (weekStart: Date) =>
    weekThursday(weekStart.getTime()).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    })

  return (
    <Card className='shadow-(--shadow-card)'>
      <CardHeader>
        <CardTitle>Previous Weeks</CardTitle>
      </CardHeader>
      <CardContent className='space-y-6'>
        {loaded && weekHistory.length === 0 && (
          <p className='text-muted-foreground'>No previous weeks yet.</p>
        )}
        {weekHistory.map((week, weekIdx) => {
          const groupedVotes = week.votes.reduce(
            (acc, vote) => {
              if (!acc[vote.option]) {
                acc[vote.option] = []
              }
              acc[vote.option].push(vote)
              return acc
            },
            {} as Record<VoteOption, Vote[]>
          )

          return (
            <div
              key={weekIdx}
              className='space-y-3 border-b pb-6 last:border-b-0 last:pb-0'
            >
              <div className='flex items-center justify-between'>
                <h3 className='text-lg font-semibold'>
                  {formatWeek(week.weekStart)}
                </h3>
                <span className='text-muted-foreground text-sm'>
                  {week.votes.length}{' '}
                  {week.votes.length === 1 ? 'vote' : 'votes'}
                </span>
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
                {(Object.keys(voteConfig) as VoteOption[]).map((option) => {
                  const optionVotes = groupedVotes[option] || []

                  return (
                    <div key={option} className='space-y-2'>
                      <Badge
                        variant='outline'
                        className={voteConfig[option].color}
                      >
                        <span className='mr-1'>{voteConfig[option].emoji}</span>
                        {optionVotes.length}
                      </Badge>
                      <div className='space-y-1'>
                        {optionVotes.map((vote, idx) => (
                          <div
                            key={idx}
                            className='bg-muted/50 rounded px-2 py-1 text-sm'
                          >
                            {vote.name}
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
