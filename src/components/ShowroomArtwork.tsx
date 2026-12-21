import React from 'react';
import type { ShowroomEstateId, ShowroomVehicleId } from '../types/game';
import { VehicleIllustration } from './VehicleIllustration';
import { HouseIllustration } from './HouseIllustration';

interface VehicleArtworkProps {
  vehicleId: ShowroomVehicleId;
  className?: string;
}

export const ShowroomVehicleArtwork: React.FC<VehicleArtworkProps> = ({
  vehicleId,
  className = 'w-full h-auto',
}) => {
  return (
    <VehicleIllustration
      modelId={vehicleId}
      className={className}
    />
  );
};

interface EstateArtworkProps {
  estateId: ShowroomEstateId;
  className?: string;
}

export const ShowroomEstateArtwork: React.FC<EstateArtworkProps> = ({
  estateId,
  className = 'w-full h-auto',
}) => {
  return <HouseIllustration propertyId={estateId} className={className} />;
};
