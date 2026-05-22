"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Phone, Eye } from "lucide-react";
import { CountdownTimer } from "./countdown-timer";
import { WorkerDetailsModal } from "./worker-details-modal";
import { useTranslations } from "next-intl";

interface Worker {
  id: string;
  name: string;
  age: number;
  gender: string;
  experienceType: string;
  skills: string[];
  profilePicture: string;
  reasonsForTransfer: string;
  listingDurationDays: number;
  displayDate: Date;
  expiryDate: Date;
  contactNumber: string;
}

interface WorkerCardProps {
  worker: Worker;
}

export function WorkerCard({ worker }: WorkerCardProps) {
  const t = useTranslations("Dashboard.KafalaTransfer");

  const calculateRemainingDays = () => {
    const now = new Date();
    const expiry = new Date(worker.expiryDate);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const [remainingDays, setRemainingDays] = useState(calculateRemainingDays());
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingDays(calculateRemainingDays());
    }, 3600000); // Check every hour for better accuracy

    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <div className="bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow">
        {/* Profile Image */}
        <div className="relative h-48 bg-muted overflow-hidden">
          <Image
            src={worker.profilePicture}
            alt={worker.name}
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <CountdownTimer remainingDays={remainingDays} />
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {/* Name and Title */}
          <div>
            <h3 className="text-lg font-bold text-foreground">{worker.name}</h3>
            <p className="text-sm text-muted-foreground">
              {worker.experienceType}
            </p>
          </div>

          {/* Basic Info */}
          <div className="flex gap-2 text-sm text-muted-foreground">
            <span className="inline-block px-2 py-1 bg-muted rounded">
              {worker.age} {t("workerCard.years")}
            </span>
            <span className="inline-block px-2 py-1 bg-muted rounded">
              {worker.gender}
            </span>
          </div>

          {/* Skills */}
          <div>
            <p className="text-xs text-muted-foreground mb-2">
              {t("workerCard.skills")}
            </p>
            <div className="flex flex-wrap gap-2">
              {worker.skills.slice(0, 3).map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 bg-secondary text-secondary-foreground text-xs rounded"
                >
                  {skill}
                </span>
              ))}
              {worker.skills.length > 3 && (
                <span className="px-2 py-1 bg-secondary text-secondary-foreground text-xs rounded">
                  +{worker.skills.length - 3}
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={() => {
                if (worker.contactNumber) {
                  window.open(`tel:${worker.contactNumber}`, "_self");
                }
              }}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
            >
              <Phone className="w-4 h-4" />
              <span>{t("workerCard.contact")}</span>
            </button>
            <button
              onClick={() => setShowDetailsModal(true)}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-primary text-primary rounded-lg hover:bg-primary/5 transition-colors text-sm font-medium"
            >
              <Eye className="w-4 h-4" />
              <span>{t("workerCard.details")}</span>
            </button>
          </div>
        </div>
      </div>
      <WorkerDetailsModal
        worker={worker}
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
      />
    </>
  );
}
