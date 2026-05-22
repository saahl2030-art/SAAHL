"use client";

import type React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const experienceLevels = ["مبتدئة", "متوسطة", "متقدمة", "خبيرة"];

export interface MaidBasicFormProps {
  formData: {
    fullName: string;
    nationality: string;
    age: string;
    experience: string;
    supervisorName: string;
    monthlySalary: string;
    officeFee: string;
    trialPeriodDays: string;
    trialPeriodFee: string;
    guaranteeAmount: string;
    // Optional fields for compatibility (ignored if not used)
    deliveryFee?: string;
  };
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => void;
  onSelectChange: (name: string, value: string) => void;
}

export function MaidBasicForm({
  formData,
  onInputChange,
  onSelectChange,
}: MaidBasicFormProps) {
  return (
    <>
      {/* Personal Details Section */}
      <Card>
        <CardHeader>
          <CardTitle>البيانات الشخصية</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="fullName">الاسم الكامل</Label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="أدخل الاسم الكامل للعاملة"
                value={formData.fullName}
                onChange={onInputChange}
                className="mt-2"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="nationality">الجنسية</Label>
              <Input
                id="nationality"
                name="nationality"
                placeholder="أدخل الجنسية"
                value={formData.nationality}
                onChange={onInputChange}
                className="mt-2"
                required
              />
            </div>

            <div>
              <Label htmlFor="age">العمر</Label>
              <Input
                id="age"
                name="age"
                type="number"
                placeholder="مثال: 28"
                value={formData.age}
                onChange={onInputChange}
                className="mt-2"
                min="18"
                max="65"
                required
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Professional Information Section */}
      <Card>
        <CardHeader>
          <CardTitle>المعلومات المهنية</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="experience">المستوى المهني</Label>
              <Select
                value={formData.experience}
                onValueChange={(value) => onSelectChange("experience", value)}
              >
                <SelectTrigger id="experience" className="mt-2">
                  <SelectValue placeholder="اختر المستوى المهني" />
                </SelectTrigger>
                <SelectContent>
                  {experienceLevels.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="supervisorName">اسم الموظف المسؤول</Label>
              <Input
                id="supervisorName"
                name="supervisorName"
                placeholder="أدخل اسم الموظف المسؤول"
                value={formData.supervisorName}
                onChange={onInputChange}
                className="mt-2"
                required={false}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pricing Information Section */}
      <Card>
        <CardHeader>
          <CardTitle>معلومات التسعير</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="monthlySalary">الراتب الشهري (درهم)</Label>
              <Input
                id="monthlySalary"
                name="monthlySalary"
                type="number"
                placeholder="مثال: 1500"
                value={formData.monthlySalary}
                onChange={onInputChange}
                className="mt-2"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div>
              <Label htmlFor="officeFee">
                اجمالي رسوم استقدام العاملة (درهم)
              </Label>
              <Input
                id="officeFee"
                name="officeFee"
                type="number"
                placeholder="مثال: 5000"
                value={formData.officeFee}
                onChange={onInputChange}
                className="mt-2"
                min="0"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="trialPeriodDays">فترة التجربة (أيام)</Label>
              <Input
                id="trialPeriodDays"
                name="trialPeriodDays"
                type="number"
                placeholder="مثال: 30"
                value={formData.trialPeriodDays}
                onChange={onInputChange}
                className="mt-2"
                min="0"
                required
              />
            </div>

            <div>
              <Label htmlFor="trialPeriodFee">رسوم فترة التجربة (درهم)</Label>
              <Input
                id="trialPeriodFee"
                name="trialPeriodFee"
                type="number"
                placeholder="مثال: 500"
                value={formData.trialPeriodFee}
                onChange={onInputChange}
                className="mt-2"
                min="0"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="guaranteeAmount">الدفعة المقدمة (درهم)</Label>
              <Input
                id="guaranteeAmount"
                name="guaranteeAmount"
                type="number"
                placeholder="مثال: 1000"
                value={formData.guaranteeAmount}
                onChange={onInputChange}
                className="mt-2"
                min="0"
                step="0.01"
                required
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

export default MaidBasicForm;
