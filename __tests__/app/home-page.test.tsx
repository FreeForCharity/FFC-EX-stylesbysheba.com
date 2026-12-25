import React from 'react'
import { render, screen } from '@testing-library/react'

// Mock TeamMemberCard since TheFreeForCharityTeam uses it
jest.mock('../../src/components/ui/TeamMemberCard', () => {
  return function MockTeamMemberCard({
    name,
    role,
  }: {
    name: string
    role: string
    linkedinUrl?: string
  }) {
    return (
      <div data-testid="team-member-card">
        <span>{name}</span>
        <span>{role}</span>
      </div>
    )
  }
})

// This site ships without a team roster, so the cards are tested with their own.
jest.mock('@/data/team', () => ({
  team: [
    { name: 'Ada Example', role: 'Founder' },
    { name: 'Ben Sample', role: 'Treasurer' },
  ],
}))

import HomePage from '../../src/app/home-page'

describe('HomePage (app/home-page)', () => {
  it('should render without crashing', () => {
    render(<HomePage />)
  })

  it('should render TheFreeForCharityTeam component', () => {
    render(<HomePage />)
    expect(screen.getAllByTestId('team-member-card').length).toBeGreaterThan(0)
  })
})
