"use client";

import { useEffect, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, FieldLabel, FieldError, FieldGroup } from "@/components/ui/field";
import { UserCheck, ShieldCheck, AlertCircle, Info, Loader2 } from "lucide-react";
import { useCreateGuru } from "../hooks/use-guru";
import { useGetHalaqoh } from "@/features/halaqoh/hooks/use-halaqoh";
import {
  GuruBadalAssignSchema,
  GuruBadalAssignValues,
} from "../schemas/guru.schema";
import type { Guru } from "../types/guru.types";

interface GuruBadalAssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guruList: Guru[];
}

export function GuruBadalAssignDialog({
  open,
  onOpenChange,
  guruList,
}: GuruBadalAssignDialogProps) {
  const { data: halaqohList = [] } = useGetHalaqoh();
  const createMutation = useCreateGuru();

  // Map halaqoh by guruId
  const halaqohByGuruId = useMemo(() => {
    const map = new Map<string, { id: string; nama: string; kelas: string }>();
    for (const h of halaqohList) {
      if (h.guruId) {
        map.set(h.guruId, { id: h.id, nama: h.nama, kelas: h.kelas });
      }
    }
    return map;
  }, [halaqohList]);

  // Existing badal accounts map by parentGuruId
  const existingBadalByParentId = useMemo(() => {
    const map = new Map<string, Guru>();
    for (const g of guruList) {
      if (g.isBadal && g.parentGuruId) {
        map.set(g.parentGuruId, g);
      }
    }
    return map;
  }, [guruList]);

  // Candidate teachers: only regular teachers (not badal)
  const candidates = useMemo(() => {
    return guruList
      .filter((g) => !g.isBadal)
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [guruList]);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<GuruBadalAssignValues>({
    resolver: zodResolver(GuruBadalAssignSchema),
    defaultValues: {
      sourceGuruId: "",
      nip: "",
      nama: "",
      program: "R",
      phone: "",
      parentGuruId: "",
      isBadal: true,
    },
  });

  const selectedSourceId = watch("sourceGuruId");
  const selectedGuru = useMemo(() => {
    return candidates.find((g) => g.id === selectedSourceId) || null;
  }, [candidates, selectedSourceId]);

  const selectedGuruHalaqoh = selectedGuru ? halaqohByGuruId.get(selectedGuru.id) : null;
  const alreadyHasBadalAccount = selectedGuru ? existingBadalByParentId.get(selectedGuru.id) : null;

  // Initialize form when opened or candidates change
  useEffect(() => {
    if (open) {
      if (candidates.length > 0) {
        const initial = candidates[0];
        reset({
          sourceGuruId: initial.id,
          nip: `${initial.nip}B`,
          nama: `${initial.nama} - Badal`,
          program: (initial.program as "R" | "T") || "R",
          phone: initial.phone || "",
          parentGuruId: initial.id,
          isBadal: true,
        });
      } else {
        reset({
          sourceGuruId: "",
          nip: "",
          nama: "",
          program: "R",
          phone: "",
          parentGuruId: "",
          isBadal: true,
        });
      }
    }
  }, [open, candidates, reset]);

  const handleSourceGuruChange = (id: string | null) => {
    if (!id) return;
    setValue("sourceGuruId", id);
    setValue("parentGuruId", id);
    const g = candidates.find((cand) => cand.id === id);
    if (g) {
      setValue("nama", `${g.nama} - Badal`);
      setValue("nip", `${g.nip}B`);
      setValue("program", (g.program as "R" | "T") || "R");
      setValue("phone", g.phone || "");
    }
  };

  const onSubmit = async (values: GuruBadalAssignValues) => {
    try {
      await createMutation.mutateAsync({
        nip: values.nip.trim(),
        nama: values.nama.trim(),
        program: values.program,
        phone: values.phone ? values.phone.trim() : null,
        isBadal: true,
        parentGuruId: values.parentGuruId || values.sourceGuruId,
      });

      onOpenChange(false);
    } catch (err) {
      console.error("Failed to generate guru badal account:", err);
    }
  };

  const isPending = createMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[540px] max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg">
                Buat Akun Badal dari Guru Terdaftar
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Buat akun baru khusus badal tanpa mengubah akun dan halaqoh asli guru
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Informative Callout */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex gap-2.5 items-start text-xs text-foreground">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="leading-relaxed space-y-1">
            <p>
              <strong>Akun Khusus Badal:</strong> Sistem akan membuatkan akun baru mandiri untuk keperluan badal. Akun utama dan kelompok halaqoh ustadz yang dipilih <strong>tetap 100% utuh dan tidak berubah</strong>.
            </p>
          </div>
        </div>

        {candidates.length === 0 ? (
          <div className="text-center py-6 text-xs text-muted-foreground">
            Tidak ada guru halaqoh yang terdaftar di sistem.
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
            <FieldGroup className="space-y-4">
              {/* Select Source Guru */}
              <Field>
                <FieldLabel htmlFor="source-guru">
                  Pilih Guru Pengajar Asal <span className="text-destructive">*</span>
                </FieldLabel>
                <Controller
                  control={control}
                  name="sourceGuruId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={handleSourceGuruChange}
                      disabled={isPending}
                    >
                      <SelectTrigger id="source-guru" className="h-10 text-xs sm:text-sm bg-background">
                        <SelectValue placeholder="Pilih Guru">
                          {selectedGuru ? (
                            <div className="flex items-center justify-between w-full pr-2">
                              <span className="font-semibold truncate">{selectedGuru.nama}</span>
                              <span className="text-[11px] text-muted-foreground font-mono ml-2">
                                ({selectedGuru.nip})
                              </span>
                            </div>
                          ) : (
                            "Pilih Guru"
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {candidates.map((guru) => {
                          const h = halaqohByGuruId.get(guru.id);
                          return (
                            <SelectItem key={guru.id} value={guru.id} className="cursor-pointer py-2">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 w-full">
                                <span className="font-medium text-xs sm:text-sm">{guru.nama}</span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    NIP: {guru.nip}
                                  </span>
                                  {h && (
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">
                                      {h.nama}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={errors.sourceGuruId ? [errors.sourceGuruId] : []} />
              </Field>

              {/* Status Note on Selected Guru */}
              {selectedGuru && (
                <div className="rounded-lg p-3 text-xs border border-border/60 bg-muted/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">Status Halaqoh Asli:</span>
                    {selectedGuruHalaqoh ? (
                      <Badge variant="outline" className="text-[11px] px-2 py-0.5">
                        Memegang: {selectedGuruHalaqoh.nama} (Kelas {selectedGuruHalaqoh.kelas})
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[11px] px-2 py-0.5 bg-primary/10 text-primary border border-primary/20">
                        Tidak Ada Halaqoh Binaan
                      </Badge>
                    )}
                  </div>

                  {alreadyHasBadalAccount && (
                    <p className="text-[11px] text-muted-foreground leading-relaxed flex items-start gap-1.5 pt-1">
                      <AlertCircle className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                      <span>
                        Info: Guru ini sudah memiliki akun badal: <strong>{alreadyHasBadalAccount.nama}</strong> ({alreadyHasBadalAccount.nip}).
                      </span>
                    </p>
                  )}
                </div>
              )}

              {/* Nama Akun Badal Baru */}
              <Field>
                <FieldLabel htmlFor="nama-badal">
                  Nama Akun Badal Baru <span className="text-destructive">*</span>
                </FieldLabel>
                <Controller
                  control={control}
                  name="nama"
                  render={({ field }) => (
                    <Input
                      id="nama-badal"
                      {...field}
                      disabled={isPending}
                      placeholder="e.g. Ust. Ahmad - Badal"
                      className="h-9 text-xs sm:text-sm bg-background"
                    />
                  )}
                />
                <FieldError errors={errors.nama ? [errors.nama] : []} />
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Format default: <code>[Nama Lengkap Ustadz] - Badal</code>
                </p>
              </Field>

              {/* NIP Akun Badal Baru */}
              <Field>
                <FieldLabel htmlFor="nip-badal">
                  NIP Akun Badal Baru <span className="text-destructive">*</span>
                </FieldLabel>
                <Controller
                  control={control}
                  name="nip"
                  render={({ field }) => (
                    <Input
                      id="nip-badal"
                      {...field}
                      disabled={isPending}
                      placeholder="e.g. 554202601011B"
                      className="h-9 text-xs sm:text-sm font-mono bg-background"
                    />
                  )}
                />
                <FieldError errors={errors.nip ? [errors.nip] : []} />
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Format default: <code>[NIP Asli]B</code>. Password login bawaan: <code>generasi554</code>.
                </p>
              </Field>

              {/* Program Penugasan Badal */}
              <Field>
                <FieldLabel htmlFor="assign-program">
                  Program Penugasan Badal <span className="text-destructive">*</span>
                </FieldLabel>
                <Controller
                  control={control}
                  name="program"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => field.onChange(val as "R" | "T")}
                      disabled={isPending}
                    >
                      <SelectTrigger id="assign-program" className="h-9 text-xs sm:text-sm bg-background">
                        <SelectValue placeholder="Pilih Program">
                          {field.value === "R"
                            ? "Program Reguler (R)"
                            : "Program Takhassus (T)"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="R">Program Reguler (R)</SelectItem>
                        <SelectItem value="T">Program Takhassus (T)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={errors.program ? [errors.program] : []} />
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Akun badal ini bertugas membadali kelompok halaqoh pada program yang dipilih.
                </p>
              </Field>

              {/* No HP (Opsional) */}
              <Field>
                <FieldLabel htmlFor="phone-badal">Nomor Telepon / WhatsApp</FieldLabel>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field }) => (
                    <Input
                      id="phone-badal"
                      {...field}
                      value={field.value || ""}
                      disabled={isPending}
                      placeholder="e.g. 081234567890"
                      className="h-9 text-xs sm:text-sm bg-background"
                    />
                  )}
                />
                <FieldError errors={errors.phone ? [errors.phone] : []} />
              </Field>
            </FieldGroup>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-border/40">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
                className="text-xs cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending || !selectedSourceId}
                className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 cursor-pointer"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Buat Akun Badal</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
