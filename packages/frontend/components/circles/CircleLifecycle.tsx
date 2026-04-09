'use client';

import { CheckCircle, Circle as CircleIcon, Lock } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { Circle } from '@kosh/shared';

interface CircleLifecycleProps {
  circle: Pick<Circle, 'status' | 'currentRound' | 'totalRounds' | 'memberCount' | 'maxMembers'>;
}

export function CircleLifecycle({ circle }: CircleLifecycleProps) {
  const steps = buildSteps(circle);

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">
        Circle Timeline
      </h3>
      <div className="relative">
        {/* Connector line */}
        <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-border" />

        <div className="space-y-3">
          {steps.map((step, i) => (
            <div key={i} className="relative flex items-start gap-4">
              {/* Step icon */}
              <div className={cn(
                'relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2',
                step.state === 'done' && 'bg-success/10 border-success text-success',
                step.state === 'current' && 'bg-violet/10 border-violet text-violet',
                step.state === 'pending' && 'bg-background border-border text-text-muted',
              )}>
                {step.state === 'done' ? (
                  <CheckCircle className="w-4 h-4" />
                ) : step.state === 'current' ? (
                  <CircleIcon className="w-4 h-4 animate-pulse" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
              </div>

              {/* Step content */}
              <div className="flex-1 min-w-0 pb-3">
                <div className={cn(
                  'text-sm font-medium',
                  step.state === 'done' && 'text-text-secondary',
                  step.state === 'current' && 'text-text-primary',
                  step.state === 'pending' && 'text-text-muted',
                )}>
                  {step.label}
                </div>
                {step.detail && (
                  <div className="text-xs text-text-muted mt-0.5">{step.detail}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type StepState = 'done' | 'current' | 'pending';

interface Step {
  label: string;
  detail?: string;
  state: StepState;
}

function buildSteps(circle: CircleLifecycleProps['circle']): Step[] {
  const steps: Step[] = [];

  const isOpen = circle.status === 'open';
  const isActive = circle.status === 'active';
  const isComplete = circle.status === 'complete';
  const isDefaulted = circle.status === 'defaulted';

  // Step 0: Circle created
  steps.push({
    label: 'Circle Created',
    state: 'done',
  });

  // Step 1: Members joining
  const allJoined = circle.memberCount >= circle.maxMembers;
  steps.push({
    label: `Members Joining (${circle.memberCount}/${circle.maxMembers})`,
    state: allJoined ? 'done' : isOpen ? 'current' : 'done',
    detail: allJoined ? 'All members joined' : `${circle.maxMembers - circle.memberCount} spots remaining`,
  });

  // Steps per round
  for (let round = 1; round <= circle.totalRounds; round++) {
    const roundDone = isActive
      ? round < circle.currentRound
      : isComplete || isDefaulted
        ? true
        : false;

    const roundCurrent = isActive && round === circle.currentRound;

    steps.push({
      label: `Round ${round} — Contributions`,
      state: roundDone ? 'done' : roundCurrent ? 'current' : 'pending',
    });

    steps.push({
      label: `Round ${round} — Payout`,
      state: roundDone ? 'done' : roundCurrent ? 'pending' : 'pending',
      detail: roundDone ? `Member #${round} received payout` : undefined,
    });
  }

  // Final step
  steps.push({
    label: isDefaulted ? 'Circle Defaulted' : 'Circle Complete',
    state: isComplete ? 'done' : isDefaulted ? 'current' : 'pending',
  });

  return steps;
}
