"use client";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import {
  Card,
  CardHeader,
  CardBody,
  DatePicker,
  RadioGroup,
  Radio,
  Select,
  SelectItem,
  addToast,
} from "@heroui/react";
import { useRouter } from "next/navigation";
import React from "react";
import { GiPadlock } from "react-icons/gi";
import { CalendarDate } from "@heroui/system/dist/types";
import { getLocalTimeZone, today } from "@internationalized/date";
import {
  CldUploadButton,
  CloudinaryUploadWidgetResults,
} from "next-cloudinary";
import { IoImage } from "react-icons/io5";

import { dateValueToDate } from "@/lib/utils";
import { Sex, Shift } from "@/../generated/prisma";
import { enrollSchema, EnrollSchema } from "@/lib/schema/enrollSchema";
import { createStudent, deleteImage } from "@/actions/memberActions";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";


export default function EnrollForm() {
  const router = useRouter();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EnrollSchema>({
    resolver: zodResolver(enrollSchema),
    mode: 'onTouched',
    defaultValues: {
      sex: Sex.MASCULINE,
    },
  });

  const classValue = watch("class"); // watch academic year to decide if certificate is required

  // Cloudinary upload handlers
  function nationalChange(result: CloudinaryUploadWidgetResults) {
    if (result.info && typeof result.info === "object") {
      const public_id = result.info.secure_url;
      setValue("nationalIdCard", public_id, { shouldValidate: true });
    }
  }

  function certificateChange(result: CloudinaryUploadWidgetResults) {
    if (result.info && typeof result.info === "object") {
      const public_id = result.info.secure_url;
      setValue("certificate", public_id, { shouldValidate: true });
    }
  }

  // Submit
  const onSubmit = async (data: EnrollSchema) => {
    // Extra runtime rule: certificate required if class !== 1
    if (data.class !== 1 && !data.certificate) {
      addToast({
        title: "Certificate is required for students beyond first year.",
        color: "danger",
        timeout: 3000,
      });
      return;
    }

    const result = await createStudent(data);
    if (result.status === "success") {
      router.push("/");
    } else {
      addToast({
        title: result.error as string,
        shouldShowTimeoutProgress: true,
        color: "danger",
        timeout: 3000,
      });
    }
  };

  return (
    <Card className="w-full sm:w-[80%] mt-6">
      <CardHeader className="flex flex-col justify-center items-center">
        <div className="flex flex-col gap-2 items-center text-secondary">
          <div className="flex flex-row items-center gap-3">
            <GiPadlock size={30} />
            <h1 className="text-2xl font-semibold">Enroll Form</h1>
          </div>
        </div>
      </CardHeader>

      <CardBody>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 flex flex-col gap-3 px-4 py-3">
            {/* Personal Details */}
            <div className="pb-2">
              <p className="text-xl mb-1 py-3">Student personal details</p>
              <div className="flex flex-col gap-4 sm:gap-8 sm:flex-row pb-2">
                <Input
                  label="Student's Name"
                  variant="bordered"
                  {...register("name")}
                  isInvalid={!!errors.name}
                  errorMessage={errors.name?.message}
                />

                <Controller
                  name="dateOfBirth"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      showMonthAndYearPickers
                      label="Student's date of birth"
                      maxValue={today(getLocalTimeZone()).subtract({ years: 6 })}
                      onChange={(e) =>
                        field.onChange(dateValueToDate(e as CalendarDate))
                      }
                      isInvalid={!!errors.dateOfBirth}
                    />
                  )}
                />
              </div>

              <Controller
                name="sex"
                control={control}
                render={({ field }) => (
                  <RadioGroup
                    {...field}
                    label="Sex"
                    orientation="horizontal"
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <Radio value={Sex.MASCULINE}>Masculine</Radio>
                    <Radio value={Sex.FEMININE}>Feminine</Radio>
                  </RadioGroup>
                )}
              />
            </div>

            {/* Academic Details */}
            <div className="flex flex-col gap-3">
              <p className="text-xl mt-3">Academic details</p>
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
                <Controller
                  name="class"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Academic year"
                      isInvalid={!!errors.class}
                      selectedKeys={field.value ? [field.value.toString()] : []}
                      onSelectionChange={(keys) => {
                        const val = keys.anchorKey
                          ? parseInt(keys.anchorKey as string)
                          : undefined;
                        field.onChange(val);
                      }}
                    >
                      <SelectItem key={"1"}>First year</SelectItem>
                      <SelectItem key={"2"}>Second year</SelectItem>
                      <SelectItem key={"3"}>Third year</SelectItem>
                      <SelectItem key={"4"}>Fourth year</SelectItem>
                      <SelectItem key={"5"}>Fifth year</SelectItem>
                    </Select>
                  )}
                />

                <Controller
                  name="shift"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Shift"
                      isInvalid={!!errors.shift}
                      selectedKeys={field.value ? [field.value] : []}
                      onSelectionChange={(keys) =>
                        field.onChange(keys.anchorKey as Shift)
                      }
                    >
                      <SelectItem key={Shift.DAYTIME}>
                        Morning (6h-13h)
                      </SelectItem>
                      <SelectItem key={Shift.NIGHTTIME}>
                        Afternoon (10h-17h)
                      </SelectItem>
                    </Select>
                  )}
                />
              </div>

              {/* Documentation */}
              <div className="flex gap-2 flex-col">
                <p className="text-xl mt-3 pb-3">Documentation</p>

                <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
                  <div className="flex-1">
                    <CldUploadButton
                      className="flex items-center gap-2 bg-secondary-500 text-white py-2 px-4 rounded-lg hover:bg-secondary/70"
                      options={{
                        maxFiles: 1,
                        resourceType: 'image',
                        clientAllowedFormats: ["jpg", "jpeg", "png", "webp"]
                      }}
                      signatureEndpoint={"/api/sign-image"}
                      uploadPreset="nm-testing"
                      onSuccess={nationalChange}
                    >
                      <IoImage size={24} />
                      Upload National ID Card
                    </CldUploadButton>
                    {errors.nationalIdCard && (
                      <p className="text-sm text-red-500">
                        {errors.nationalIdCard.message}
                      </p>
                    )}
                  </div>

                  <div className="flex-1">
                    {classValue !== 1 && (
                      <CldUploadButton
                        className="flex items-center gap-2 bg-secondary-500 text-white py-2 px-4 rounded-lg hover:bg-secondary/70"
                        options={{
                          maxFiles: 1,
                          resourceType: 'image',
                          clientAllowedFormats: ["jpg", "jpeg", "png", "webp"]
                        }}
                        signatureEndpoint={"/api/sign-image"}
                        uploadPreset="nm-testing"
                        onSuccess={certificateChange}
                      >
                        <IoImage size={24} />
                        Upload Certificate
                      </CldUploadButton>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <Button
              className="mt-4"
              color="secondary"
              type="submit"
              isLoading={isSubmitting}
            >
              Submit
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

