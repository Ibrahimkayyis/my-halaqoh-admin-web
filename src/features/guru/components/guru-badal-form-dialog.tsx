"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Field, FieldLabel, FieldError, FieldGroup } from "@/components/ui/field";
import { Camera, Info, UserCheck } from "lucide-react";

import { GuruBadalFormSchema, type GuruBadalFormValues } from "../schemas/guru.schema";
import { useCreateGuru } from "../hooks/use-guru";
import { uploadGuruPhoto } from "@/lib/firebase/storage";

interface GuruBadalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GuruBadalFormDialog({ open, onOpenChange }: GuruBadalFormDialogProps) {
  const { t } = useTranslation(["guru", "common"]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const createMutation = useCreateGuru();

  const { control, handleSubmit, reset, formState: { errors } } = useForm<GuruBadalFormValues>({
    resolver: zodResolver(GuruBadalFormSchema),
    defaultValues: {
      nip: "",
      nama: "",
      program: "R",
      phone: "",
      isBadal: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        nip: "",
        nama: "",
        program: "R",
        phone: "",
        isBadal: true,
      });
      setPhotoPreview(null);
      setPhotoFile(null);
    }
  }, [open, reset]);

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: GuruBadalFormValues) => {
    setIsUploading(true);

    try {
      let profilePictureUrl: string | null = null;
      if (photoFile) {
        profilePictureUrl = await uploadGuruPhoto(photoFile, data.nip);
      }

      await createMutation.mutateAsync({
        nip: data.nip,
        nama: data.nama,
        program: data.program,
        phone: data.phone || null,
        profilePicture: profilePictureUrl,
        isBadal: true,
      });

      onOpenChange(false);
    } catch (e) {
      console.error("Failed to submit guru badal form:", e);
    } finally {
      setIsUploading(false);
    }
  };

  const isPending = createMutation.isPending || isUploading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[500px] max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg">
                Tambah Guru Badal Tetap
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Akun khusus pengganti guru halaqoh yang berhalangan hadir
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Informative Callout */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex gap-2.5 items-start text-xs text-foreground">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Guru badal tidak memiliki kelompok halaqoh tetap dan bertugas menggantikan guru halaqoh pada program yang ditentukan saat berhalangan hadir.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-2">
          {/* Photo Upload */}
          <div className="flex justify-center mb-2">
            <div className="relative group cursor-pointer" onClick={handlePhotoClick}>
              <div className="w-20 h-20 rounded-full bg-muted border-2 border-dashed border-muted-foreground/30 flex items-center justify-center overflow-hidden">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-6 h-6 text-muted-foreground/50" />
                )}
              </div>
              <div className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary flex items-center justify-center shadow-xs border-2 border-surface">
                <Camera className="w-3.5 h-3.5 text-primary-foreground" />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>
          </div>

          <FieldGroup className="space-y-4">
            {/* NIP Field */}
            <Field>
              <FieldLabel htmlFor="badal-nip">
                {t("guru:form.nipLabel")} <span className="text-destructive">*</span>
              </FieldLabel>
              <Controller
                name="nip"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    id="badal-nip"
                    placeholder="Contoh: 19850101001"
                    maxLength={13}
                    className="h-9 text-xs sm:text-sm"
                  />
                )}
              />
              <FieldError errors={[errors.nip]} />
            </Field>

            {/* Nama Field */}
            <Field>
              <FieldLabel htmlFor="badal-nama">
                Nama Guru Badal <span className="text-destructive">*</span>
              </FieldLabel>
              <Controller
                name="nama"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    id="badal-nama"
                    placeholder="Contoh: Ustadz Badal Ahmad"
                    className="h-9 text-xs sm:text-sm"
                  />
                )}
              />
              <FieldError errors={[errors.nama]} />
            </Field>

            {/* Program Field (Wajib Spesifik R atau T) */}
            <Field>
              <FieldLabel htmlFor="badal-program">
                Program Penugasan Badal <span className="text-destructive">*</span>
              </FieldLabel>
              <Controller
                name="program"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => field.onChange((val as "R" | "T") || "R")}
                  >
                    <SelectTrigger id="badal-program" className="h-9 text-xs sm:text-sm">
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
              <p className="text-[11px] text-muted-foreground mt-1">
                Akun ini hanya dapat membadali halaqoh pada program yang dipilih.
              </p>
              <FieldError errors={[errors.program]} />
            </Field>

            {/* Phone Field */}
            <Field>
              <FieldLabel htmlFor="badal-phone">
                {t("guru:form.phoneLabel")}
              </FieldLabel>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    id="badal-phone"
                    placeholder={t("guru:form.phonePlaceholder")}
                    className="h-9 text-xs sm:text-sm"
                  />
                )}
              />
              <FieldError errors={[errors.phone]} />
            </Field>
          </FieldGroup>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="text-xs h-9 cursor-pointer"
            >
              {t("common:actions.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 cursor-pointer"
            >
              {isPending ? "Menyimpan..." : "Tambah Guru Badal"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
