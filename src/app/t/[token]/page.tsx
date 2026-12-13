"use client";

import { useParams } from "next/navigation";
import { GuestTable } from "@/components/guest/guest-table";

export default function TablePage() {
  const { token } = useParams<{ token: string }>();
  return <GuestTable token={token} />;
}
