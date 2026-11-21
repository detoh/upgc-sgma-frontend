'use client';

import { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, Calendar, CreditCard, Loader2, Check } from 'lucide-react';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

interface Plan {
  id: string;
  type: string;
  nom: string;
  description: string;
  prixMensuel: number;
  prixAnnuel: number;
  maxMembres: number | null;
  maxUtilisateurs: number | null;
  fonctionnalites: any;
}

interface StatutAbonnement {
  organisation: { id: string; nom: string; slug: string };
  abonnement: {
    statut: string;
    dateDebutEssai: string | null;
    dateFinEssai: string | null;
    dateExpiration: string | null;
    joursRestants: number;
    estExpiré: boolean;
    estEnEssai: boolean;
  };
  planActuel: {
    id: string;
    type: string;
    nom: string;
    prixMensuel: number;
    prixAnnuel: number;
  } | null;
}

export default function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [statut, setStatut] = useState<StatutAbonnement | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [plansRes, statutRes] = await Promise.all([
        api.get('/billing/plans'),
        api.get('/billing/statut'),
      ]);
      setPlans(plansRes.data);
      setStatut(statutRes.data);
    } catch (error) {
      console.error('Erreur chargement billing:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChoisirPlan = (planId: string) => {
    router.push(`/dashboard/billing/payer?planId=${planId}`);
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const estSuspendu = statut?.abonnement.statut === 'SUSPENDU';
  const estExpiré = statut?.abonnement.estExpiré;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Abonnement & Facturation</h1>
        <p className="text-gray-600">Gérez votre plan et vos paiements</p>
      </div>

      {/* Alertes */}
      {estSuspendu && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-800">
            Votre abonnement est suspendu. Veuillez renouveler pour continuer à utiliser la plateforme.
          </p>
        </div>
      )}

      {estExpiré && !estSuspendu && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-800">
            Votre abonnement a expiré. Renouvelez maintenant pour éviter la suspension.
          </p>
        </div>
      )}

      {statut?.abonnement.estEnEssai && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
          <Calendar className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-blue-800">
            Vous êtes en période d'essai. Il reste <strong>{statut.abonnement.joursRestants} jour(s)</strong> avant expiration.
          </p>
        </div>
      )}

      {/* Statut actuel */}
      {statut?.planActuel && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-2">Plan actuel</h2>
          <p className="text-gray-600 mb-4">
            {statut.planActuel.nom} - {statut.planActuel.prixMensuel.toLocaleString()} XOF/mois
          </p>
          <div className="flex items-center gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              estSuspendu 
                ? 'bg-red-100 text-red-800' 
                : 'bg-green-100 text-green-800'
            }`}>
              {statut.abonnement.statut}
            </span>
            {statut.abonnement.dateExpiration && (
              <span className="text-sm text-gray-600">
                Expire le {new Date(statut.abonnement.dateExpiration).toLocaleDateString('fr-FR')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Plans disponibles */}
      <div>
        <h2 className="text-2xl font-semibold mb-4">Choisissez votre plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const estPlanActuel = statut?.planActuel?.id === plan.id;
            const estGratuit = plan.prixMensuel === 0;
            
            return (
              <div 
                key={plan.id} 
                className={`bg-white border-2 rounded-lg p-6 flex flex-col ${
                  estPlanActuel ? 'border-blue-600' : 'border-gray-200'
                }`}
              >
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold">{plan.nom}</h3>
                    {estPlanActuel && (
                      <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
                        Actuel
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 text-sm">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="text-3xl font-bold">
                    {estGratuit ? (
                      'Gratuit'
                    ) : (
                      <>
                        {plan.prixMensuel.toLocaleString()} XOF
                        <span className="text-sm font-normal text-gray-500">/mois</span>
                      </>
                    )}
                  </div>
                  {!estGratuit && (
                    <p className="text-xs text-gray-500 mt-1">
                      ou {plan.prixAnnuel.toLocaleString()} XOF/an (économisez {Math.round((1 - plan.prixAnnuel / (plan.prixMensuel * 12)) * 100)}%)
                    </p>
                  )}
                </div>
                
                <div className="space-y-2 mb-6 flex-1">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <span className="text-sm">
                      {plan.maxMembres ? `${plan.maxMembres} membres max` : 'Membres illimités'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <span className="text-sm">
                      {plan.maxUtilisateurs ? `${plan.maxUtilisateurs} utilisateurs` : 'Utilisateurs illimités'}
                    </span>
                  </div>
                  {plan.fonctionnalites?.rapportsAG && (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Rapports AG</span>
                    </div>
                  )}
                  {plan.fonctionnalites?.importCSV && (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Import CSV</span>
                    </div>
                  )}
                  {plan.fonctionnalites?.emailsAuto && (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Emails automatiques</span>
                    </div>
                  )}
                  {plan.fonctionnalites?.smsNotif && (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Notifications SMS</span>
                    </div>
                  )}
                </div>

                <button 
                  className={`w-full py-2 px-4 rounded-lg font-medium transition ${
                    estPlanActuel || estGratuit
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                  onClick={() => handleChoisirPlan(plan.id)}
                  disabled={estPlanActuel || estGratuit}
                >
                  {estPlanActuel ? 'Plan actuel' : estGratuit ? 'Inclus' : 'Choisir ce plan'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bouton historique */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <CreditCard className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Historique des paiements</h2>
        </div>
        <button 
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          onClick={() => router.push('/dashboard/billing/historique')}
        >
          Voir l'historique
        </button>
      </div>
    </div>
  );
}