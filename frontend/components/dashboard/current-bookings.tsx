import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia } from "@/components/ui/empty"
import { Calendar } from "lucide-react"

interface Booking {
  id: string
  sponsor: string
  maid: string
  status: "pending" | "interview" | "confirmed"
}

const bookings: Booking[] = [
  // {
  //   id: "1",
  //   sponsor: "أحمد المكتوم",
  //   maid: "فاطمة الجميل",
  //   status: "pending",
  // },
  // {
  //   id: "2",
  //   sponsor: "نورا القاسمي",
  //   maid: "ديوي ساري",
  //   status: "interview",
  // },
  // {
  //   id: "3",
  //   sponsor: "خالد بن زايد",
  //   maid: "أنجالي باتيل",
  //   status: "interview",
  // },
]

const statusConfig = {
  pending: { label: "قيد الانتظار", variant: "secondary" as const },
  interview: { label: "مقابلة", variant: "outline" as const },
  confirmed: { label: "مؤكد", variant: "default" as const },
}

export function CurrentBookings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>الحجوزات الحالية</CardTitle>
      </CardHeader>
      <CardContent>
        {bookings.length > 0 ? (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const status = statusConfig[booking.status]
              return (
                <div key={booking.id} className="pb-4 border-b last:border-0 last:pb-0 flex items-start justify-between">
                  <div>
                    <p className="font-medium text-sm">{booking.sponsor}</p>
                    <p className="text-xs text-muted-foreground">العاملة: {booking.maid}</p>
                  </div>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
              )
            })}
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>لا توجد حجوزات حالياً</EmptyTitle>
              <EmptyDescription>
                سيتم عرض الحجوزات الجديدة هنا بمجرد توفرها.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyMedia variant="icon">
              <Calendar className="size-6" />
            </EmptyMedia>
          </Empty>
        )}
      </CardContent>
    </Card>
  )
}