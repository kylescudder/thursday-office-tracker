import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

type VoteOption = 'yes' | 'no' | 'could-be-convinced'

interface Vote {
  name: string
  option: VoteOption
  timestamp: Date
}

interface CurrentVotesProps {
  votes: Vote[]
  // False until the first response, so the empty state is never a guess.
  loaded: boolean
}

const voteConfig = {
  yes: {
    label: 'Sign me up 🔥',
    color: 'bg-linear-to-r from-primary to-primary-glow text-primary-foreground'
  },
  no: {
    label: 'No thank you 🏠',
    color:
      'bg-linear-to-r from-secondary to-secondary/80 text-secondary-foreground'
  },
  'could-be-convinced': {
    label: 'I could be convinced 👥',
    color: 'bg-linear-to-r from-accent to-accent/80 text-accent-foreground'
  }
}

export function CurrentVotes({ votes, loaded }: CurrentVotesProps) {
  const groupedVotes = votes.reduce(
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
    <Card className='shadow-(--shadow-card)'>
      <CardHeader>
        <CardTitle>This Week's Squad</CardTitle>
      </CardHeader>
      <CardContent className='space-y-4'>
        {loaded && votes.length === 0 && (
          <p className='text-muted-foreground'>
            No votes yet this week. Be the first!
          </p>
        )}
        {(Object.keys(voteConfig) as VoteOption[]).map((option) => {
          const optionVotes = groupedVotes[option] || []
          if (optionVotes.length === 0) return null

          return (
            <div key={option} className='space-y-2'>
              <div className='flex items-center gap-2'>
                <Badge className={voteConfig[option].color}>
                  {voteConfig[option].label}
                </Badge>
                <span className='text-muted-foreground text-sm'>
                  {optionVotes.length}{' '}
                  {optionVotes.length === 1 ? 'person' : 'people'}
                </span>
              </div>
              <div className='flex flex-wrap gap-2'>
                {optionVotes.map((vote, idx) => (
                  <div
                    key={idx}
                    className='bg-muted rounded-full px-3 py-1 text-sm font-medium'
                  >
                    {vote.name}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
