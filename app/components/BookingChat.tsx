"use client";

import React, { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import BottomSheet from "./motion/BottomSheet";

export default function BookingChat({
  bookingId,
  vehicleName,
  open,
  onClose,
}: {
  bookingId: string;
  vehicleName: string;
  open: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<Array<{ _id: string; text: string; mine: boolean; createdAt: string }>>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    fetch(`/api/bookings/${bookingId}/messages`)
      .then((response) => response.ok ? response.json() : [])
      .then((data) => setMessages(Array.isArray(data) ? data : []))
      .catch(() => setMessages([]));
  }, [open, bookingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim() || loading) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/bookings/${bookingId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.data) {
        setMessages((current) => [...current, data.data]);
        setText("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={vehicleName} kicker="Booking chat" maxWidthClass="md:max-w-[420px]">
      <div className="h-[55svh] md:h-[520px] flex flex-col">
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {messages.length === 0 ? (
            <p className="rounded-[14px] bg-[#F6F5F2] px-4 py-3 text-sm text-[#64748B]">No messages yet.</p>
          ) : messages.map((message) => (
            <div key={message._id} className={`max-w-[82%] rounded-[18px] px-3.5 py-2.5 text-sm ${message.mine ? "ml-auto rounded-br-[6px] bg-[#0F3D2E] text-white" : "rounded-bl-[6px] bg-[#F6F5F2] border border-[#E5E7EB] text-[#14171A]"}`}>
              {message.text}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} className="mt-3 flex gap-2 border-t border-[#E5E7EB] pt-3">
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={1000}
            placeholder="Write a message…"
            className="h-[52px] min-w-0 flex-1 rounded-full border border-[#E5E7EB] px-4 text-sm"
          />
          <button type="submit" disabled={loading || !text.trim()} aria-label="Send message" className="h-[52px] w-[52px] rounded-full bg-[#0F3D2E] text-white disabled:opacity-50 flex items-center justify-center">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </BottomSheet>
  );
}
