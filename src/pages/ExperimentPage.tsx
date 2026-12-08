import React from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { getExperimentById } from '../registry/experimentRegistry';
import { ExperimentWorkbench } from '../components/experiment/ExperimentWorkbench';

interface ExperimentPageProps {
  forcedId?: string;
}

export const ExperimentPage: React.FC<ExperimentPageProps> = ({ forcedId }) => {
  const { experimentId } = useParams<{ experimentId: string }>();
  const resolvedId = forcedId ?? experimentId ?? '';
  const experiment = getExperimentById(resolvedId);

  if (!experiment) {
    return <Navigate to="/" replace />;
  }

  if (experiment.isDemonstration) {
    return <Navigate to="/demonstrations/hele-shaw" replace />;
  }

  return <ExperimentWorkbench experiment={experiment} />;
};
