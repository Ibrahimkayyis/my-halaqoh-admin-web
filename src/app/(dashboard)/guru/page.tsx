"use client";

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { isValidAuthUid } from "@/lib/utils/auth-uid";
import { PageContainer } from "@/components/layout/page-container";
import { GuruFilterBar } from "@/features/guru/components/guru-filter-bar";
import { GuruTable } from "@/features/guru/components/guru-table";
import { GuruFormDialog } from "@/features/guru/components/guru-form-dialog";
import { GuruBadalFormDialog } from "@/features/guru/components/guru-badal-form-dialog";
import { GuruBadalAssignDialog } from "@/features/guru/components/guru-badal-assign-dialog";
import { GuruBulkDialog } from "@/features/guru/components/guru-bulk-dialog";
import { GuruDeleteDialog } from "@/features/guru/components/guru-delete-dialog";
import { GuruBulkDeleteDialog } from "@/features/guru/components/guru-bulk-delete-dialog";
import { BulkActionFab } from "@/components/ui/bulk-action-fab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, FileUp, UserCheck, BookOpen, UserPlus } from "lucide-react";

import { 
  useGetGuru, 
  useUpdateGuru,
  useDeleteGuru, 
  useBulkDeleteGuru,
  useResetPasswordGuru 
} from "@/features/guru/hooks/use-guru";
import type { Guru } from "@/features/guru/types/guru.types";

export default function GuruPage() {
  const { t } = useTranslation(["guru", "common"]);

  // Tab State: "halaqoh" or "badal"
  const [activeTab, setActiveTab] = useState<"halaqoh" | "badal">("halaqoh");

  const [formOpen, setFormOpen] = useState(false);
  const [badalFormOpen, setBadalFormOpen] = useState(false);
  const [assignBadalOpen, setAssignBadalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  
  // Selection mode state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedGuru, setSelectedGuru] = useState<Guru | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filter States
  const [search, setSearch] = useState("");
  const [selectedProgram, setSelectedProgram] = useState("semua");

  // Queries & Mutations
  const { data: guruList = [], isLoading } = useGetGuru();
  const updateMutation = useUpdateGuru();
  const deleteMutation = useDeleteGuru();
  const bulkDeleteMutation = useBulkDeleteGuru();
  const resetPasswordMutation = useResetPasswordGuru();

  // Split into Halaqoh and Badal groups
  const halaqohGurus = useMemo(() => guruList.filter((g) => !g.isBadal), [guruList]);
  const badalGurus = useMemo(() => guruList.filter((g) => !!g.isBadal), [guruList]);

  const handleOpenForm = (guru: Guru | null = null) => {
    setSelectedGuru(guru);
    setFormOpen(true);
  };

  const handleDeleteClick = (guru: Guru) => {
    setSelectedGuru(guru);
    setDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedGuru) return;
    try {
      await deleteMutation.mutateAsync(selectedGuru.id);
      setSelectedIds((prev) => prev.filter((id) => id !== selectedGuru.id));
      setDeleteOpen(false);
      setSelectedGuru(null);
    } catch (e) {
      console.error("Delete failed:", e);
    }
  };

  const handleResetPassword = (guru: Guru) => {
    if (!isValidAuthUid(guru.authUid)) {
      toast.error("Akun Autentikasi guru belum aktif atau tidak valid.");
      return;
    }
    if (confirm(`Apakah Anda yakin ingin mereset password untuk guru ${guru.nama}? Password akan dikembalikan ke default: "generasi554"`)) {
      resetPasswordMutation.mutate(guru.authUid);
    }
  };

  // Selection Handlers
  const handleEnterSelectionMode = () => {
    setIsSelectionMode(true);
    setSelectedIds([]);
  };

  const handleExitSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedIds([]);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = (visibleIds: string[]) => {
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkDeleteMutation.mutateAsync(selectedIds);
      setSelectedIds([]);
      setIsSelectionMode(false);
      setBulkDeleteOpen(false);
    } catch (e) {
      console.error("Bulk delete failed:", e);
    }
  };

  // Base list depending on active tab
  const currentBaseList = activeTab === "halaqoh" ? halaqohGurus : badalGurus;

  // Client-side filtering logic
  const filteredGuru = useMemo(() => {
    return currentBaseList.filter((guru) => {
      // 1. Filter by search (Nama or NIP)
      if (search) {
        const queryVal = search.toLowerCase();
        const matchNama = guru.nama.toLowerCase().includes(queryVal);
        const matchNip = guru.nip.includes(queryVal);
        if (!matchNama && !matchNip) return false;
      }

      // 2. Filter by Program
      if (selectedProgram !== "semua") {
        if (guru.program !== selectedProgram) return false;
      }

      return true;
    });
  }, [currentBaseList, search, selectedProgram]);

  const selectedGurusList = useMemo(() => {
    return guruList.filter((g) => selectedIds.includes(g.id));
  }, [guruList, selectedIds]);

  return (
    <PageContainer>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-primary">
            {t("guru:subtitle")}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manajemen data ustadz pembimbing halaqoh dan guru badal tetap pesantren
          </p>
        </div>

        {/* Action Buttons based on Active Tab */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {activeTab === "halaqoh" ? (
            <>
              <Button
                onClick={() => handleOpenForm(null)}
                size="sm"
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer h-9 px-3.5"
              >
                <Plus className="w-4 h-4" />
                <span>Input Guru Halaqoh</span>
              </Button>
              <Button
                onClick={() => setBulkOpen(true)}
                variant="outline"
                size="sm"
                className="gap-2 text-xs sm:text-sm font-semibold rounded-lg border-border/60 hover:bg-muted cursor-pointer h-9 px-3.5"
              >
                <FileUp className="w-4 h-4 text-muted-foreground" />
                <span>Upload CSV/XLSX</span>
              </Button>
            </>
          ) : (
            <>
              <Button
                onClick={() => setAssignBadalOpen(true)}
                size="sm"
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer h-9 px-3.5"
              >
                <UserCheck className="w-4 h-4" />
                <span>Tetapkan dari Guru Terdaftar</span>
              </Button>
              <Button
                onClick={() => setBadalFormOpen(true)}
                variant="outline"
                size="sm"
                className="gap-2 text-xs sm:text-sm font-semibold rounded-lg border-border/60 hover:bg-muted cursor-pointer h-9 px-3.5"
              >
                <Plus className="w-4 h-4 text-muted-foreground" />
                <span>Akun Badal Baru</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tabs Layout: Guru Halaqoh vs Guru Badal Tetap */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val as "halaqoh" | "badal");
          setSelectedIds([]);
          setIsSelectionMode(false);
        }}
        className="space-y-4"
      >
        <TabsList className="bg-muted/60 p-1 rounded-xl h-auto flex flex-wrap gap-1 max-w-fit border border-border/50">
          <TabsTrigger
            value="halaqoh"
            className="group gap-2 text-xs sm:text-sm font-semibold rounded-lg px-3.5 py-1.5 transition-all cursor-pointer data-active:[&_svg]:text-primary-foreground [&[data-active]_svg]:text-primary-foreground"
          >
            <BookOpen className="w-4 h-4 text-primary transition-colors group-data-active:text-primary-foreground group-data-[active]:text-primary-foreground" />
            <span>Guru Halaqoh ({halaqohGurus.length})</span>
          </TabsTrigger>
          <TabsTrigger
            value="badal"
            className="group gap-2 text-xs sm:text-sm font-semibold rounded-lg px-3.5 py-1.5 transition-all cursor-pointer data-active:[&_svg]:text-primary-foreground [&[data-active]_svg]:text-primary-foreground"
          >
            <UserCheck className="w-4 h-4 text-primary transition-colors group-data-active:text-primary-foreground group-data-[active]:text-primary-foreground" />
            <span>Guru Badal ({badalGurus.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 2 Info Banner when on Badal */}
        <TabsContent value="badal" className="space-y-4 mt-0 outline-none">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  Daftar Akun Guru Badal (Pengganti)
                </p>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Akun pengajar khusus badal yang bertugas menggantikan kelompok halaqoh saat ustadz asli berhalangan hadir. Anda dapat membuat akun badal dari ustadz terdaftar atau menambahkan akun baru.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => setAssignBadalOpen(true)}
              className="shrink-0 text-xs bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 cursor-pointer h-8"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Buat dari Guru Terdaftar</span>
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {/* Filter Bar (Search + Program Filter) */}
      <GuruFilterBar 
        search={search}
        setSearch={setSearch}
        selectedProgram={selectedProgram}
        setSelectedProgram={setSelectedProgram}
        filteredCount={filteredGuru.length}
        totalCount={currentBaseList.length}
      />
      
      {/* Teachers Table */}
      <GuruTable 
        data={filteredGuru}
        isLoading={isLoading}
        onEdit={handleOpenForm}
        onDelete={handleDeleteClick}
        onResetPassword={handleResetPassword}
        isSelectionMode={isSelectionMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAll={handleToggleSelectAll}
      />

      {/* Form Dialog: Add/Edit Regular Guru */}
      <GuruFormDialog 
        open={formOpen} 
        onOpenChange={setFormOpen} 
        editData={selectedGuru}
      />

      {/* Dialog: Assign Existing Teacher as Badal */}
      <GuruBadalAssignDialog
        open={assignBadalOpen}
        onOpenChange={setAssignBadalOpen}
        guruList={guruList}
      />

      {/* Form Dialog: Add Brand New Badal Teacher */}
      <GuruBadalFormDialog 
        open={badalFormOpen} 
        onOpenChange={setBadalFormOpen} 
      />

      {/* Bulk Upload Dialog */}
      <GuruBulkDialog 
        open={bulkOpen} 
        onOpenChange={setBulkOpen} 
      />

      {/* Delete Dialog */}
      <GuruDeleteDialog 
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        guruName={selectedGuru?.nama}
        onConfirm={handleConfirmDelete}
        isPending={deleteMutation.isPending}
      />

      {/* Bulk Delete Dialog */}
      <GuruBulkDeleteDialog 
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        selectedGurus={selectedGurusList}
        onConfirm={handleConfirmBulkDelete}
        isPending={bulkDeleteMutation.isPending}
      />

      {/* Floating Action Button (FAB) for Bulk Delete */}
      <BulkActionFab
        isSelectionMode={isSelectionMode}
        selectedCount={selectedIds.length}
        onEnterSelectionMode={handleEnterSelectionMode}
        onExitSelectionMode={handleExitSelectionMode}
        onDelete={() => setBulkDeleteOpen(true)}
        triggerLabel={t("guru:bulkDelete.triggerFab", "Hapus Masal")}
        cancelLabel={t("guru:bulkDelete.cancelFab", "Batal")}
        deleteLabel={t("guru:bulkDelete.deleteFab", { 
          count: selectedIds.length,
          defaultValue: "Hapus" 
        })}
        itemCountLabel="guru dipilih"
      />
    </PageContainer>
  );
}
