import type { Conversation } from "@/lib/types";
import { format } from "date-fns";
import { Mail, MailOpen } from "lucide-react";

interface ConversationThreadProps {
  conversations: Conversation[];
}

export default function ConversationThread({ conversations }: ConversationThreadProps) {
  if (conversations.length === 0) {
    return <p className="text-gray-500 text-sm">No messages yet.</p>;
  }

  return (
    <div className="space-y-4">
      {conversations.map((msg) => (
        <div
          key={msg.id}
          className={`flex gap-3 ${msg.direction === "outbound" ? "flex-row-reverse" : "flex-row"}`}
        >
          <div
            className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
              msg.direction === "outbound" ? "bg-blue-100" : "bg-gray-100"
            }`}
          >
            {msg.direction === "outbound" ? (
              <Mail className="h-4 w-4 text-blue-600" />
            ) : (
              <MailOpen className="h-4 w-4 text-gray-600" />
            )}
          </div>

          <div
            className={`max-w-[75%] rounded-lg p-4 ${
              msg.direction === "outbound"
                ? "bg-blue-50 border border-blue-100"
                : "bg-gray-50 border border-gray-100"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium text-gray-600">
                {msg.direction === "outbound" ? "Petram Properties" : "Applicant"}
              </span>
              <span className="text-xs text-gray-400">
                {format(new Date(msg.created_at), "d MMM yyyy, HH:mm")}
              </span>
            </div>
            {msg.subject && (
              <p className="text-xs text-gray-500 mb-1 font-medium">{msg.subject}</p>
            )}
            <p className="text-sm text-gray-800 whitespace-pre-wrap">{msg.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
