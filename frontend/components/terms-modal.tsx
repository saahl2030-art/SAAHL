"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TermsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgree: () => void;
}

const ConditionsContent = () => (
  <div className="space-y-6 text-right">
    <section>
      <h3 className="font-bold text-lg mb-2">1. التعريفات</h3>
      <ul className="list-disc list-inside space-y-1">
        <li>
          <strong>المنصة:</strong> النظام الإلكتروني الذي يتيح عرض البيانات
          وتسهيل التواصل بين الكفيل ومكاتب الاستقدام.
        </li>
        <li>
          <strong>الكفيل:</strong> المستخدم الباحث عن مساعدة منزلية عبر المنصة.
        </li>
        <li>
          <strong>المكتب:</strong> مكتب الاستقدام المُسجّل الذي يعرض بيانات
          المساعدات المنزلية.
        </li>
        <li>
          <strong>المستخدم:</strong> كل من يقوم بإنشاء حساب أو استخدام أي من
          خدمات المنصة.
        </li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">2. نطاق عمل المنصة</h3>
      <p>
        تعمل المنصة كوسيط تقني فقط لعرض البيانات وتسهيل التواصل، ولا تُعد جهة
        توظيف، ولا تمثل أي طرف من أطراف التعاقد، ولا تشارك في أي اتفاق يتم بين
        الكفيل والمكتب.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">3. عدم تحمل المسؤولية</h3>
      <p className="mb-2">
        لا تتحمل المنصة أي مسؤولية قانونية أو مالية أو تعاقدية عن:
      </p>
      <ul className="list-disc list-inside space-y-1">
        <li>أي نزاع أو خلاف ينشأ بين الكفيل والمكتب.</li>
        <li>أي التزام أو إخلال ناتج عن الاتفاقات بين الأطراف.</li>
        <li>
          أي أضرار مباشرة أو غير مباشرة تنتج عن استخدام المنصة أو الاعتماد على
          محتواها.
        </li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">4. دقة البيانات والمحتوى</h3>
      <ul className="list-disc list-inside space-y-1">
        <li>
          يتحمل المكتب المسؤولية الكاملة عن صحة ودقة وتحديث جميع البيانات والصور
          والمعلومات التي يقوم بنشرها.
        </li>
        <li>لا تضمن المنصة اكتمال أو صحة أو استمرار أي بيانات معروضة.</li>
        <li>يتحمل الكفيل مسؤولية التحقق من صحة البيانات قبل اتخاذ أي إجراء.</li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">5. عدم الضمان</h3>
      <p className="mb-2">لا تضمن المنصة:</p>
      <ul className="list-disc list-inside space-y-1">
        <li>توفر العاملة أو استمرار العرض.</li>
        <li>مطابقة البيانات للواقع بعد التواصل أو الحجز.</li>
        <li>إتمام أي اتفاق أو تحقيق أي نتيجة متوقعة.</li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">6. الدفع والتعاملات المالية</h3>
      <p>
        المنصة لا تستلم ولا تدير ولا تتوسط في أي عمليات دفع أو تحويل مالي بين
        الكفيل والمكتب، وأي تعامل مالي يتم خارج المنصة وعلى مسؤولية الأطراف
        بالكامل.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">7. التواصل بين الأطراف</h3>
      <p>
        أي تواصل يتم بين الكفيل والمكتب، سواء داخل أو خارج المنصة، يتم على
        مسؤولية الأطراف، ولا تتحمل المنصة أي تبعات ناتجة عن مشاركة بيانات
        الاتصال.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">8. النزاعات والشكاوى</h3>
      <ul className="list-disc list-inside space-y-1">
        <li>المنصة غير ملزمة بالتدخل أو التحكيم أو لحل النزاعات.</li>
        <li>
          في حال حدوث أي خلاف، يُنصح بالرجوع إلى الجهات الرسمية المختصة داخل
          الدولة.
        </li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">9. التحقق من المكاتب</h3>
      <p>
        لا يُعد عرض المكتب في المنصة اعتماداً رسمياً أو ضماناً منها، ويتحمل
        الكفيل مسؤولية التحقق من ترخيص المكتب وصلاحيته لدى الجهات المختصة.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">10. إساءة الاستخدام</h3>
      <ul className="list-disc list-inside space-y-1">
        <li>
          يُمنع استخدام المنصة لأي أغراض احتيالية أو مضللة أو مخالفة للقوانين.
        </li>
        <li>
          ويحق للمنصة تعليق أو إيقاف أو حذف أي حساب أو محتوى مخالف دون إشعار
          مسبق.
        </li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">11. إيقاف أو تعديل الخدمات</h3>
      <p className="mb-2">تحتفظ المنصة بحق:</p>
      <ul className="list-disc list-inside space-y-1">
        <li>تعديل أو تحديث أو إيقاف أي جزء من خدماتها.</li>
        <li>حذف أي محتوى أو حساب يخالف الشروط أو القوانين المعمول بها.</li>
      </ul>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">12. التعديلات على الشروط</h3>
      <p>
        يحق للمنصة تعديل هذه الشروط والأحكام في أي وقت، ويُعد استمرار استخدام
        المنصة بعد التعديل موافقة ضمنية على الشروط المُحدّثة.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">13. الخصوصية وحماية البيانات</h3>
      <p>
        تلتزم المنصة بحماية بيانات المستخدمين وفق سياسة الخصوصية المعتمدة، ولا
        تشارك البيانات إلا في الحدود النظامية أو عند الطلب الرسمي من الجهات
        المختصة.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">14. القوة القاهرة</h3>
      <p>
        لا تتحمل المنصة أي مسؤولية عن التأخير أو الإلغاء الناتج عن ظروف خارجة عن
        الإرادة مثل القرارات الحكومية، الأعطال التقنية، أو الكوارث.
      </p>
    </section>

    <section>
      <h3 className="font-bold text-lg mb-2">15. القانون المطبق والاختصاص</h3>
      <p>
        تخضع هذه الشروط والأحكام وتُفسّر وفقاً للقوانين المعمول بها في{" "}
        <strong>دولة الإمارات العربية المتحدة</strong>، وتكون المحاكم المختصة
        داخل الدولة هي الجهة القضائية المختصة.
      </p>
    </section>

    <hr className="border-gray-200 dark:border-gray-800" />

    <section>
      <h3 className="font-bold text-lg mb-2">16. الإقرار والموافقة</h3>
      <p>
        بإنشاء الحساب أو استخدام المنصة، يقر المستخدم بأنه قرأ وفهم ووافق على
        جميع الشروط والأحكام وسياسة الاستخدام دون أي تحفظ.
      </p>
    </section>
  </div>
);

export function TermsModal({ open, onOpenChange, onAgree }: TermsModalProps) {
  const [canConfirm, setCanConfirm] = useState(false);

  const handleConfirm = () => {
    onAgree();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl overflow-y-auto max-h-[80vh] flex flex-col"
        dir="rtl"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-right">
            الشروط والأحكام وسياسة الاستخدام
          </DialogTitle>
        </DialogHeader>

        {/* <ScrollArea className="flex-1 p-4 border rounded-md bg-muted/20 h-[70vh]"> */}
          <ConditionsContent />
        {/* </ScrollArea> */}

        <DialogFooter className="flex-col gap-4 sm:flex-col items-start border-t pt-4">
          <div className="flex items-center gap-2 w-full">
            <Checkbox
              id="terms-agree"
              checked={canConfirm}
              className="shadow-none border border-black"
              onCheckedChange={(checked) => setCanConfirm(checked as boolean)}
            />
            <label
              htmlFor="terms-agree"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              أوافق على الشروط والأحكام وسياسة الاستخدام
            </label>
          </div>
          <Button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="w-full sm:w-auto self-end"
          >
            تأكيد الموافقة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
