"use client";

import { useState, useEffect } from "react";
import { FloatingNavbar } from "@/components/kafala-transfer/floating-navbar";
import { AddWorkerForm } from "@/components/kafala-transfer/add-worker-form";
import { WorkerCard } from "@/components/kafala-transfer/worker-card";
import { api } from "@/lib/api";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { KafalaLegalModal } from "@/components/kafala-transfer/legal-declaration-modal";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Filter,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  SearchX,
  Loader,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface Worker {
  id: string;
  name: string;
  age: number;
  gender: string;
  experienceType: string;
  nationality: string;
  currentStatus: string;
  skills: string[];
  profilePicture: string;
  reasonsForTransfer: string;
  listingDurationDays: number;
  displayDate: Date;
  expiryDate: Date;
  contactNumber: string;
  isListed?: boolean;
  isPaid?: boolean;
}

export default function KafalaTransferPage() {
  const t = useTranslations("Dashboard.KafalaTransfer");
  const [isLoading, setIsLoading] = useState(true);
  const [publicWorkers, setPublicWorkers] = useState<Worker[]>([]);
  const [myWorkers, setMyWorkers] = useState<Worker[]>([]);
  const [myTokens, setMyTokens] = useState<{ [postId: string]: string }>({});
  const [editUrl, setEditUrl] = useState<string>("");
  const [checkoutUrl, setCheckoutUrl] = useState<string>("");
  const [showEditUrlDialog, setShowEditUrlDialog] = useState(false);
  const [kafalaTermsAccepted, setKafalaTermsAccepted] = useState(false);
  const [showKafalaTermsModal, setShowKafalaTermsModal] = useState(false);

  // Load saved tokens from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    const savedTokens = localStorage.getItem("kafala_edit_tokens");
    if (savedTokens) {
      setMyTokens(JSON.parse(savedTokens));
    }
  }, []);

  const fetchWorkers = async () => {
    try {
      const publicPosts = await api.getKafalaPosts();

      const mapPost = (p: any): Worker => ({
        id: p.id.toString(),
        name: p.name,
        age: p.age,
        gender: p.gender,
        experienceType: p.experience_type,
        nationality: p.nationality,
        currentStatus: p.current_status,
        skills: p.skills,
        profilePicture: p.profile_picture,
        reasonsForTransfer: p.reasons_for_transfer,
        listingDurationDays: p.listing_duration_days,
        displayDate: new Date(p.start_date),
        expiryDate: new Date(p.expiry_date),
        contactNumber: p.contact_number,
        isListed: p.is_active,
        isPaid: p.is_paid,
      });

      setPublicWorkers(publicPosts.map(mapPost));

      // Fetch "My Workers" using stored tokens
      if (typeof window === "undefined") return;

      const savedTokensStr = localStorage.getItem("kafala_edit_tokens");
      if (savedTokensStr) {
        const tokensMap = JSON.parse(savedTokensStr);
        const ownedPostIds = Object.keys(tokensMap);

        if (ownedPostIds.length > 0) {
          try {
            const ownedPostsPromises = ownedPostIds.map(
              (id) =>
                api
                  .get<any>(
                    `/kafala/posts/get-with-token/?post_id=${id}&edit_token=${tokensMap[id]}`
                  )
                  .catch(() => null) // Ignore failed fetches (e.g. deleted or invalid token)
            );
            const results = await Promise.all(ownedPostsPromises);
            const validOwnedPosts = results
              .filter((p) => p !== null)
              .map(mapPost);
            setMyWorkers(validOwnedPosts);
          } catch (e) {
            console.error("Failed to fetch owned posts", e);
          }
        }
      }
    } catch (error) {
      console.error("Failed to fetch workers", error);
      toast.error(t("messages.fetchFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, []);

  // Handle Stripe return params and edit tokens from URL
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);

    // Stripe payment handling
    const payment = params.get("payment");
    if (payment === "success") {
      fetchWorkers();
      setTimeout(() => fetchWorkers(), 1500);
    }

    // Anonymous edit handling
    const editPostId = params.get("edit");
    const editToken = params.get("token");

    if (editPostId && editToken) {
      // Store token in localStorage if not already there
      const savedTokens = localStorage.getItem("kafala_edit_tokens");
      const tokens = savedTokens ? JSON.parse(savedTokens) : {};
      if (tokens[editPostId] !== editToken) {
        tokens[editPostId] = editToken;
        localStorage.setItem("kafala_edit_tokens", JSON.stringify(tokens));
        setMyTokens(tokens);
      }

      // Fetch post data to edit
      const fetchEditPost = async () => {
        try {
          const response = await api.get<any>(
            `/kafala/posts/get-with-token/?post_id=${editPostId}&edit_token=${editToken}`
          );
          const worker: Worker = {
            id: response.id.toString(),
            name: response.name,
            age: response.age,
            gender: response.gender,
            experienceType: response.experience_type,
            nationality: response.nationality,
            currentStatus: response.current_status,
            skills: response.skills,
            profilePicture: response.profile_picture,
            reasonsForTransfer: response.reasons_for_transfer,
            listingDurationDays: response.listing_duration_days,
            displayDate: new Date(response.start_date),
            expiryDate: new Date(response.expiry_date),
            contactNumber: response.contact_number,
            isListed: response.is_active,
            isPaid: response.is_paid,
          };
          setEditingWorker(worker);
          setShowAddForm(true);

          // Clean up URL
          const newUrl = window.location.pathname;
          window.history.replaceState({}, "", newUrl);
        } catch (e) {
          console.error("Failed to fetch edit post", e);
          toast.error(t("messages.invalidLink"));
        }
      };
      fetchEditPost();
    }
  }, []);

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [professionFilter, setProfessionFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [confirmAction, setConfirmAction] = useState<{
    type: "delete" | "unlist" | "relist";
    workerId: string;
    workerName: string;
  } | null>(null);

  // Filter and sort workers from public list
  const filteredWorkers = publicWorkers
    .filter((w) => w.isListed)
    .filter((w) => {
      const matchesSearch =
        w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.skills.some((s) =>
          s.toLowerCase().includes(searchQuery.toLowerCase())
        );
      const matchesProfession =
        professionFilter === "all" || w.experienceType === professionFilter;
      const matchesGender = genderFilter === "all" || w.gender === genderFilter;

      return matchesSearch && matchesProfession && matchesGender;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return (
            new Date(b.displayDate).getTime() -
            new Date(a.displayDate).getTime()
          );
        case "oldest":
          return (
            new Date(a.displayDate).getTime() -
            new Date(b.displayDate).getTime()
          );
        case "age_asc":
          return a.age - b.age;
        case "age_desc":
          return b.age - a.age;
        case "duration_asc":
          return a.listingDurationDays - b.listingDurationDays;
        case "duration_desc":
          return b.listingDurationDays - a.listingDurationDays;
        default:
          return 0;
      }
    });

  // Get unique professions for filter
  const uniqueProfessions = Array.from(
    new Set(
      publicWorkers.filter((w) => w.isListed).map((w) => w.experienceType)
    )
  );

  const handleAddWorker = async (newWorker: any) => {
    if (editingWorker) {
      // Handle Edit using edit token
      const token = myTokens[editingWorker.id];
      if (!token) {
        toast.error(t("messages.tokenNotFound"));
        return;
      }

      try {
        const payload = {
          post_id: editingWorker.id,
          edit_token: token,
          name: newWorker.name,
          age: newWorker.age,
          gender: newWorker.gender,
          experience_type: newWorker.experienceType,
          nationality: newWorker.nationality,
          current_status: newWorker.currentStatus,
          skills: newWorker.skills,
          reasons_for_transfer: newWorker.reasonsForTransfer,
          contact_number: newWorker.contactNumber,
          // Only include profile_picture if a new file was selected
          ...(newWorker.profile_picture_file && {
            profile_picture: newWorker.profile_picture_file,
          }),
        };

        await api.editKafalaPostWithToken(payload);
        fetchWorkers();
        toast.success(t("messages.updateSuccess"));
      } catch (e) {
        console.error("Error updating post", e);
        toast.error(t("messages.updateFailed"));
      }
      setEditingWorker(null);
    } else {
      // Create new post
      try {
        const payload = {
          name: newWorker.name,
          age: newWorker.age,
          gender: newWorker.gender,
          experience_type: newWorker.experienceType,
          nationality: newWorker.nationality,
          current_status: newWorker.currentStatus,
          skills: newWorker.skills,
          profile_picture: newWorker.profile_picture_file,
          reasons_for_transfer: newWorker.reasonsForTransfer,
          listing_duration_days: newWorker.listingDurationDays,
          start_date:
            newWorker.displayDate instanceof Date
              ? newWorker.displayDate.toISOString().split("T")[0]
              : newWorker.displayDate,
          contact_number: newWorker.contactNumber,
        };

        const result = await api.createKafalaPostWithPayment(payload);

        // Save edit token to localStorage
        if (result.edit_token) {
          const newTokens = {
            ...myTokens,
            [result.post.id]: result.edit_token,
          };
          setMyTokens(newTokens);
          localStorage.setItem("kafala_edit_tokens", JSON.stringify(newTokens));

          // Show edit URL to user
          setEditUrl(result.edit_url || "");
          setCheckoutUrl(result.checkout_url || "");
          setShowEditUrlDialog(true);

          // Refresh workers list so the new post (even if unpaid/inactive) might show up for them if they have the token
          fetchWorkers();
          toast.success(t("messages.createSuccess"));
        }
      } catch (e) {
        console.error("Error creating post", e);
        toast.error(t("messages.createFailed"));
      }
    }
    setShowAddForm(false);
  };

  const handleEditWorker = (worker: Worker) => {
    setEditingWorker(worker);
    setShowAddForm(true);
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;

    try {
      const token = myTokens[confirmAction.workerId];

      if (confirmAction.type === "delete") {
        if (token) {
          await api.deleteKafalaPostWithToken(confirmAction.workerId, token);
        } else {
          await api.deleteKafalaPost(parseInt(confirmAction.workerId));
        }
        toast.success(t("messages.deleteSuccess"));
      } else if (confirmAction.type === "unlist") {
        if (token) {
          await api.editKafalaPostWithToken({
            post_id: confirmAction.workerId,
            edit_token: token,
            is_active: false,
          });
        } else {
          await api.updateKafalaPost(parseInt(confirmAction.workerId), {
            is_active: false,
          });
        }
        toast.success(t("messages.unlistSuccess"));
      } else if (confirmAction.type === "relist") {
        if (token) {
          await api.editKafalaPostWithToken({
            post_id: confirmAction.workerId,
            edit_token: token,
            is_active: true,
          });
        } else {
          await api.updateKafalaPost(parseInt(confirmAction.workerId), {
            is_active: true,
          });
        }
        toast.success(t("messages.relistSuccess"));
      }
      fetchWorkers();
    } catch (e) {
      console.error("Error performing action", e);
      toast.error(t("messages.actionFailed"));
    }

    setConfirmAction(null);
  };

  const handleDeleteWorker = (workerId: string, workerName: string) => {
    setConfirmAction({ type: "delete", workerId, workerName });
  };

  const handleToggleWorkerListing = (
    workerId: string,
    workerName: string,
    isCurrentlyListed: boolean
  ) => {
    setConfirmAction({
      type: isCurrentlyListed ? "unlist" : "relist",
      workerId,
      workerName,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader className="w-10 h-10 text-primary animate-spin" />
          <p className="text-muted-foreground font-medium animate-pulse">
            {t("messages.loading")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <FloatingNavbar />

      <main className="pt-24 pb-12 container mx-auto px-4 max-w-7xl">
        {/* Owned Sections - My Requests */}
        {myWorkers.length > 0 && (
          <section className="bg-secondary/10 rounded-3xl p-6 mb-12 border border-border/50">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
              <div className="text-center md:text-right">
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  {t("owner.activeRequests")}
                </h2>
                <p className="text-muted-foreground">
                  {t("owner.manageDescription")}
                </p>
              </div>
              <button
                onClick={() => setShowAddForm(true)}
                className="w-full md:w-auto px-8 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:scale-[1.02] active:scale-[0.98] transition-all whitespace-nowrap shadow-lg shadow-primary/20"
              >
                {t("owner.addNew")}
              </button>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <span>{t("owner.myTransferRequests")}</span>
                <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
                  {myWorkers.length}
                </span>
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {myWorkers.map((worker) => (
                  <div
                    key={worker.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-card rounded-2xl border border-border/50 hover:border-primary/20 transition-all gap-4"
                  >
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-primary/10 shrink-0">
                        <img
                          src={worker.profilePicture}
                          alt={worker.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-foreground">
                            {worker.name}
                          </p>
                          {new Date(worker.expiryDate) < new Date() && (
                            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold bg-muted text-muted-foreground rounded-full">
                              {t("owner.expired")}
                            </span>
                          )}
                          {!worker.isListed &&
                            new Date(worker.expiryDate) >= new Date() && (
                              <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 rounded-full">
                                {t("owner.unlisted")}
                              </span>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {worker.experienceType} • {worker.nationality} •{" "}
                          {worker.age} {t("workerCard.years")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0">
                      {worker.isListed ? (
                        <button
                          onClick={() =>
                            handleToggleWorkerListing(
                              worker.id,
                              worker.name,
                              worker.isListed ?? true
                            )
                          }
                          className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30 rounded-xl transition-colors"
                        >
                          {t("owner.actions.unlist")}
                        </button>
                      ) : worker.isPaid ? (
                        <button
                          disabled={new Date(worker.expiryDate) < new Date()}
                          onClick={() =>
                            handleToggleWorkerListing(
                              worker.id,
                              worker.name,
                              worker.isListed ?? false
                            )
                          }
                          className={cn(
                            "flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-xl transition-colors",
                            new Date(worker.expiryDate) < new Date()
                              ? "text-muted-foreground bg-muted cursor-not-allowed opacity-50"
                              : "text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30"
                          )}
                        >
                          {t("owner.actions.relist")}
                        </button>
                      ) : (
                        <button
                          onClick={async () => {
                            try {
                              const result = await api.payForKafalaPost(
                                parseInt(worker.id)
                              );
                              if (result.checkout_url) {
                                window.location.href = result.checkout_url;
                              }
                            } catch (e) {
                              console.error("Error starting payment", e);
                              toast.error(t("messages.paymentFailed"));
                            }
                          }}
                          className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-200 rounded-xl transition-colors"
                        >
                          {t("owner.actions.completePayment")}
                        </button>
                      )}
                      <button
                        onClick={() => handleEditWorker(worker)}
                        className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5 rounded-xl transition-colors"
                      >
                        {t("owner.actions.edit")}
                      </button>
                      <button
                        onClick={() =>
                          handleDeleteWorker(worker.id, worker.name)
                        }
                        className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
                      >
                        {t("owner.actions.delete")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Add New Request Section - Available to all visitors */}
        {!myWorkers.length && (
          <section className="bg-primary/5 rounded-3xl p-8 mb-12 border border-primary/10 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">
              {t("addSection.title")}
            </h2>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
              {t("addSection.description")}
            </p>
            <button
              onClick={() => setShowAddForm(true)}
              className="px-8 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-primary/20"
            >
              {t("addSection.button")}
            </button>
          </section>
        )}

        {/* Visitor Section - Worker Cards */}
        <section>
          <div className="mb-10 text-center md:text-right">
            <h2 className="text-3xl font-extrabold text-foreground mb-3">
              {t("visitor.title")}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t("visitor.description")}
            </p>
          </div>

          {/* Filters Section */}
          <div className="bg-card rounded-2xl border border-border/50 p-4 mb-8 space-y-4">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t("visitor.filters.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-10 h-10 bg-background rtl:text-right"
                />
              </div>

              {/* Filters Group */}
              <div className="flex flex-wrap gap-2 flex-1 lg:flex-none">
                <Select
                  value={professionFilter}
                  onValueChange={setProfessionFilter}
                >
                  <SelectTrigger className="w-[140px] h-10 bg-background rtl:text-right">
                    <Filter className="w-4 h-4 ml-2" />
                    <SelectValue
                      placeholder={t("visitor.filters.profession")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("visitor.filters.allProfessions")}
                    </SelectItem>
                    {uniqueProfessions.map((prof) => (
                      <SelectItem key={prof} value={prof}>
                        {prof}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={genderFilter} onValueChange={setGenderFilter}>
                  <SelectTrigger className="w-[140px] h-10 bg-background rtl:text-right">
                    <ArrowUpDown className="w-4 h-4 ml-2" />
                    <SelectValue placeholder={t("visitor.filters.gender")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("visitor.filters.all")}
                    </SelectItem>
                    <SelectItem value="ذكر">
                      {t("visitor.filters.male")}
                    </SelectItem>
                    <SelectItem value="أنثى">
                      {t("visitor.filters.female")}
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[160px] h-10 bg-background rtl:text-right">
                    <SlidersHorizontal className="w-4 h-4 ml-2" />
                    <SelectValue placeholder={t("visitor.filters.sortBy")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">
                      {t("visitor.filters.sortOptions.newest")}
                    </SelectItem>
                    <SelectItem value="oldest">
                      {t("visitor.filters.sortOptions.oldest")}
                    </SelectItem>
                    <SelectItem value="age_asc">
                      {t("visitor.filters.sortOptions.ageAsc")}
                    </SelectItem>
                    <SelectItem value="age_desc">
                      {t("visitor.filters.sortOptions.ageDesc")}
                    </SelectItem>
                    <SelectItem value="duration_asc">
                      {t("visitor.filters.sortOptions.expirySoon")}
                    </SelectItem>
                    <SelectItem value="duration_desc">
                      {t("visitor.filters.sortOptions.mostTime")}
                    </SelectItem>
                  </SelectContent>
                </Select>

                {(searchQuery ||
                  professionFilter !== "all" ||
                  genderFilter !== "all" ||
                  sortBy !== "newest") && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSearchQuery("");
                      setProfessionFilter("all");
                      setGenderFilter("all");
                      setSortBy("newest");
                    }}
                    className="h-10 w-10 text-muted-foreground hover:text-foreground"
                    title={t("visitor.filters.reset")}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground px-1">
              <span>{t("visitor.resultsCount")}:</span>
              <span className="font-medium text-foreground">
                {filteredWorkers.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
            {filteredWorkers.map((worker) => (
              <WorkerCard key={worker.id} worker={worker} />
            ))}
          </div>

          {filteredWorkers.length === 0 && (
            <div className="text-center py-20 bg-secondary/5 rounded-3xl border-2 border-dashed border-border/50">
              <div className="flex justify-center mb-4">
                <SearchX className="w-16 h-16 text-muted-foreground/50" />
              </div>
              <p className="text-muted-foreground text-xl">
                {t("visitor.emptyState")}
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Add/Edit Worker Form Dialog */}
      <Dialog
        open={showAddForm}
        onOpenChange={(open) => {
          if (!open) {
            setEditingWorker(null);
          }
          setShowAddForm(open);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <AddWorkerForm
            initialWorker={editingWorker}
            onSubmit={handleAddWorker}
            onCancel={() => {
              setEditingWorker(null);
              setShowAddForm(false);
            }}
            onDelete={
              editingWorker
                ? () => {
                    handleDeleteWorker(editingWorker.id, editingWorker.name);
                    setShowAddForm(false);
                  }
                : undefined
            }
          />
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog
        open={!!confirmAction}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
      >
        <AlertDialogContent className="rtl" dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.type === "delete" &&
                t("dialogs.confirmDelete.title")}
              {confirmAction?.type === "unlist" &&
                t("dialogs.confirmUnlist.title")}
              {confirmAction?.type === "relist" &&
                t("dialogs.confirmRelist.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.type === "delete" && (
                <span>
                  {t("dialogs.confirmDelete.description1")}{" "}
                  <span className="font-semibold text-foreground">
                    {confirmAction.workerName}
                  </span>{" "}
                  {t("dialogs.confirmDelete.description2")}
                </span>
              )}
              {confirmAction?.type === "unlist" && (
                <span>
                  {t("dialogs.confirmUnlist.description1")}{" "}
                  <span className="font-semibold text-foreground">
                    {confirmAction.workerName}
                  </span>{" "}
                  {t("dialogs.confirmUnlist.description2")}
                </span>
              )}
              {confirmAction?.type === "relist" && (
                <span>
                  {t("dialogs.confirmRelist.description1")}{" "}
                  <span className="font-semibold text-foreground">
                    {confirmAction.workerName}
                  </span>{" "}
                  {t("dialogs.confirmRelist.description2")}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel className="text-base">
              {t("addForm.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={
                confirmAction?.type === "delete"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {confirmAction?.type === "delete" && t("addForm.delete")}
              {confirmAction?.type === "unlist" && t("owner.actions.unlist")}
              {confirmAction?.type === "relist" && t("owner.actions.relist")}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit URL Dialog */}
      <Dialog open={showEditUrlDialog} onOpenChange={setShowEditUrlDialog}>
        <DialogContent className="max-w-md">
          <div className="text-center py-4">
            <h3 className="text-xl font-bold text-foreground mb-4">
              {t("dialogs.success.title")}
            </h3>
            <p className="text-muted-foreground mb-6">
              {t("dialogs.success.description")}
              <strong> {t("dialogs.success.paymentReminder")}</strong>
            </p>

            <div className="bg-secondary/20 p-4 rounded-lg mb-4 break-all text-sm font-mono border border-border">
              {editUrl}
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(editUrl);
                  toast.success(t("messages.linkCopied"));
                }}
                className="w-full px-6 py-3 bg-secondary text-secondary-foreground rounded-xl font-semibold hover:bg-secondary/80 transition-all border border-border"
              >
                {t("dialogs.success.copyButton")}
              </button>

              {checkoutUrl && (
                <button
                  onClick={() => {
                    window.location.href = checkoutUrl;
                  }}
                  disabled={!kafalaTermsAccepted}
                  className={`w-full px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold transition-all shadow-lg ${
                    kafalaTermsAccepted
                      ? "hover:scale-[1.02] active:scale-[0.98] shadow-primary/20"
                      : "opacity-50 cursor-not-allowed grayscale"
                  }`}
                >
                  {t("dialogs.success.payButton")}
                </button>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-4">
              {t("dialogs.success.autoSaved")}
            </p>

            <div className="flex items-center gap-2 pt-4 bg-primary/5 p-3 rounded-lg border border-primary/10">
              <Checkbox
                id="kafala-terms"
                checked={kafalaTermsAccepted}
                className="border border-gray-300 shadow-none h-5 w-5"
                onCheckedChange={() => setShowKafalaTermsModal(true)}
                onClick={(e) => {
                  e.preventDefault();
                  setShowKafalaTermsModal(true);
                }}
              />
              <label
                htmlFor="kafala-terms"
                className="text-sm font-medium leading-none cursor-pointer hover:text-primary transition-colors text-right flex-1"
                onClick={() => setShowKafalaTermsModal(true)}
              >
                {t("dialogs.success.legalAgree")}
              </label>
            </div>

            <KafalaLegalModal
              open={showKafalaTermsModal}
              onOpenChange={setShowKafalaTermsModal}
              onAgree={() => setKafalaTermsAccepted(true)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
