"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  MoreVertical,
  Send,
  Paperclip,
  X,
  FileText,
} from "lucide-react";
import { api, Conversation, ChatMessage, authHelpers } from "@/lib/api";
import Link from "next/link";
import Pusher from "pusher-js";
import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { useTranslations, useLocale } from "next-intl";

export default function MessagesPage() {
  const t = useTranslations("Dashboard.Messages");
  const locale = useLocale();
  const dateLocale = locale === "ar" ? ar : enUS;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<
    number | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [showSidebar, setShowSidebar] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pusherRef = useRef<Pusher | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<File[]>([]);

  // Memoize currentUser to prevent unnecessary re-renders of effects
  const currentUser = useMemo(() => authHelpers.getUser(), []);
  const currentUserId = currentUser?.id;

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Load conversations
  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await api.getConversations();
      setConversations(data);

      // Auto-select first conversation if exists
      if (data.length > 0 && !selectedConversation) {
        setSelectedConversation(data[0].id);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load messages for selected conversation
  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation);
      markConversationAsRead(selectedConversation);
    }
  }, [selectedConversation]);

  const loadMessages = async (conversationId: number) => {
    try {
      const data = await api.getConversationMessages(conversationId);
      setMessages(data);
      setTimeout(scrollToBottom, 100);
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const markConversationAsRead = async (conversationId: number) => {
    try {
      await api.markConversationAsRead(conversationId);
      // Update unread count in conversations list
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId ? { ...conv, unread_count: 0 } : conv
        )
      );
    } catch (error) {
      console.error("Failed to mark conversation as read:", error);
    }
  };

  // Setup Pusher real-time connection
  useEffect(() => {
    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "mt1";

    if (!pusherKey) {
      console.warn("Pusher key not configured");
      return;
    }

    // Initialize Pusher
    const pusher = new Pusher(pusherKey, {
      cluster: pusherCluster,
      forceTLS: true,
    });

    pusherRef.current = pusher;

    // Subscribe to selected conversation channel
    if (selectedConversation) {
      const channel = pusher.subscribe(`conversation-${selectedConversation}`);

      channel.bind("new-message", (data: ChatMessage) => {
        // Recalculate is_own_message based on current user
        // The payload comes with is_own_message calculated for the sender
        const messageWithCorrectOwnership = {
          ...data,
          is_own_message: currentUser
            ? data.sender.id === currentUser.id
            : false,
        };

        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some((m) => m.id === messageWithCorrectOwnership.id)) {
            return prev;
          }
          return [...prev, messageWithCorrectOwnership];
        });
        scrollToBottom();

        // Mark as read if message is from other user
        if (data.sender.id !== currentUser?.id) {
          markConversationAsRead(selectedConversation);
        }
      });

      channel.bind("message-read", (data: { message_id: number }) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === data.message_id ? { ...msg, is_read: true } : msg
          )
        );
      });

      channel.bind(
        "conversation-read",
        (data: { conversation_id: number; read_by: number }) => {
          if (data.read_by !== currentUser?.id) {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.is_own_message ? { ...msg, is_read: true } : msg
              )
            );
          }
        }
      );
    }

    // Subscribe to user's private channel for new conversation notifications
    if (currentUser) {
      const userChannel = pusher.subscribe(`private-user-${currentUser.id}`);

      userChannel.bind("new-message-notification", (data: any) => {
        // Reload conversations to show new message
        loadConversations();

        // If the conversation is not currently selected, show notification
        if (data.conversation_id !== selectedConversation) {
          // Could add toast notification here
          console.log("New message from:", data.sender.display_name);
        }
      });
    }

    return () => {
      if (selectedConversation) {
        pusher.unsubscribe(`conversation-${selectedConversation}`);
      }
      if (currentUserId) {
        pusher.unsubscribe(`private-user-${currentUserId}`);
      }
      pusher.disconnect();
    };
  }, [selectedConversation, currentUserId]);

  const handleSendMessage = async () => {
    if (
      (!messageInput.trim() && attachments.length === 0) ||
      !selectedConversation ||
      sending
    )
      return;

    const content = messageInput.trim();
    setMessageInput("");
    setSending(true);

    try {
      const newMessage = await api.sendMessage(
        selectedConversation,
        content,
        attachments
      );
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === newMessage.id);
        if (exists) return prev;
        return [...prev, newMessage];
      });
      setAttachments([]); // Clear attachments after sending
      scrollToBottom();

      // Update conversation's last message
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === selectedConversation
            ? {
                ...conv,
                last_message: {
                  id: newMessage.id,
                  content: newMessage.content,
                  created_at: newMessage.created_at,
                  is_read: false,
                  sender_id: newMessage.sender.id,
                },
                updated_at: new Date().toISOString(),
              }
            : conv
        )
      );
    } catch (error) {
      console.error("Failed to send message:", error);
      setMessageInput(content); // Restore message on error
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSelectConversation = (id: number) => {
    setSelectedConversation(id);
    setShowSidebar(false);
    setAttachments([]); // Clear attachments when switching conversations
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setAttachments((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const currentConversation = conversations.find(
    (c) => c.id === selectedConversation
  );

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return format(date, "h:mm a", { locale: dateLocale });
    } else if (diffInHours < 48) {
      return t("yesterday");
    } else {
      return format(date, "d MMM", { locale: dateLocale });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const sharedFiles = messages
    .flatMap((m) => m.attachments || [])
    .map((att) => ({
      name: att.file_name,
      size: att.file_size_formatted,
      type: att.file_type,
      url: att.file_url,
      icon: <FileText className="w-5 h-5 text-muted-foreground" />,
    }));

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="mt-4 text-muted-foreground">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold mb-2">{t("noConversations")}</h2>
          <p className="text-muted-foreground">{t("startHint")}</p>
          <div className="mt-6">
            <Button
              onClick={() => (window.location.href = "/dashboard/office")}
            >
              {t("backToDashboard")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Left Sidebar - Conversations List */}
      <div
        className={`fixed inset-0 z-40 lg:static lg:z-auto lg:relative w-full lg:w-72 xl:w-80 border-l border-border flex flex-col bg-card transition-all duration-300 ${
          showSidebar ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-4 sm:p-6 border-b border-border flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {t("title")}
            </h1>
            <button
              onClick={() => setShowSidebar(false)}
              className="lg:hidden p-2 hover:bg-muted rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              className="pr-9 bg-muted text-sm border-0 rounded-lg h-10"
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 sm:p-3">
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => handleSelectConversation(conversation.id)}
                className={`w-full p-3 sm:p-4 rounded-xl mb-2 text-right transition-all duration-200 ${
                  selectedConversation === conversation.id
                    ? "bg-secondary/70 shadow-sm border border-primary/20"
                    : "hover:bg-muted/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0">
                    <Avatar className="w-12 h-12 sm:w-14 sm:h-14">
                      {conversation.other_participant.avatar && (
                        <AvatarImage
                          src={conversation.other_participant.avatar}
                        />
                      )}
                      <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground font-semibold">
                        {getInitials(
                          conversation.other_participant.display_name
                        )}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-sm truncate">
                        {conversation.other_participant.display_name}
                      </h3>
                      {conversation.unread_count > 0 && (
                        <Badge className="flex-shrink-0 rounded-full w-5 h-5 flex items-center justify-center p-0 bg-primary text-xs">
                          {conversation.unread_count}
                        </Badge>
                      )}
                    </div>
                    {conversation.last_message && (
                      <>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                          {conversation.last_message.content}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          {formatTimestamp(
                            conversation.last_message.created_at
                          )}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-background overflow-hidden">
        {currentConversation && (
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-border flex items-center justify-between bg-card flex-shrink-0 gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setShowSidebar(true)}
                className="lg:hidden p-2 hover:bg-muted rounded-md transition-colors flex-shrink-0"
              >
                <Search className="w-5 h-5" />
              </button>
              <Avatar className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0">
                {currentConversation.other_participant.avatar && (
                  <AvatarImage
                    src={currentConversation.other_participant.avatar}
                  />
                )}
                <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-sm font-semibold">
                  {getInitials(
                    currentConversation.other_participant.display_name
                  )}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="font-semibold text-sm sm:text-base truncate">
                  {currentConversation.other_participant.display_name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {currentConversation.other_participant.role === "OFFICE"
                    ? t("roles.office")
                    : t("roles.sponsor")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 sm:h-10 sm:w-10"
                  >
                    <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link
                      href="/dashboard/office"
                      className="w-full cursor-pointer"
                    >
                      {t("backToDashboard")}
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        )}

        <ScrollArea className="flex-1 h-[calc(100vh-200px)]">
          <div className="p-4 sm:p-6 space-y-4">
            {selectedConversation && (
              <div className="flex items-center justify-center">
                <span className="text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full">
                  {format(new Date(), "d MMMM yyyy", { locale: dateLocale })}
                </span>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.is_own_message ? "justify-start" : "justify-end"
                } animate-in fade-in slide-in-from-bottom-2 duration-300`}
              >
                <div
                  className={`max-w-xs sm:max-w-sm lg:max-w-md ${
                    message.is_own_message
                      ? "bg-primary text-primary-foreground rounded-3xl rounded-tr-sm shadow-sm"
                      : "bg-muted text-foreground rounded-3xl rounded-tl-sm shadow-sm"
                  } px-4 sm:px-5 py-3 sm:py-4 space-y-2`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {message.content}
                  </p>

                  {message.attachments && message.attachments.length > 0 && (
                    <div className="space-y-2 mt-3">
                      {message.attachments.map((file, index) => (
                        <a
                          key={index}
                          href={file.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`rounded-lg p-3 flex items-center gap-2 transition-colors ${
                            message.is_own_message
                              ? "bg-primary-foreground/20 hover:bg-primary-foreground/30"
                              : "bg-background/50 hover:bg-background"
                          }`}
                        >
                          <div className="text-lg flex-shrink-0">📄</div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium truncate">
                              {file.file_name}
                            </p>
                            <p className="text-xs opacity-75">
                              {file.file_size_formatted}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 mt-2">
                    <p className="text-xs opacity-75">
                      {format(new Date(message.created_at), "h:mm a", {
                        locale: dateLocale,
                      })}
                    </p>
                    {message.is_own_message && (
                      <p className="text-xs opacity-75">
                        {message.is_read ? "✓✓" : "✓"}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {selectedConversation && (
          <div className="p-3 sm:p-4 bg-card border-t border-border flex-shrink-0">
            {attachments.length > 0 && (
              <div className="flex gap-2 mb-2 overflow-x-auto pb-2">
                {attachments.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-full text-xs font-medium flex-shrink-0"
                  >
                    <span className="max-w-[150px] truncate">{file.name}</span>
                    <button
                      onClick={() => removeAttachment(index)}
                      className="hover:text-destructive transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2 sm:gap-3">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                multiple
                onChange={handleFileSelect}
              />

              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 hover:bg-muted rounded-lg"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="w-4 h-4 sm:w-5 sm:h-5" />
              </Button>

              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={t("writePlaceholder")}
                className="flex-1 text-sm h-10 sm:h-11 rounded-lg border-0 bg-muted hover:bg-muted/80 transition-colors"
                disabled={sending}
              />

              <Button
                onClick={handleSendMessage}
                disabled={
                  (!messageInput.trim() && attachments.length === 0) || sending
                }
                size="icon"
                className="h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 rounded-lg hover:shadow-md transition-all"
              >
                <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {currentConversation && (
        <div className="hidden xl:flex w-72 border-l border-border flex-col bg-card p-6 flex-shrink-0 overflow-y-auto">
          {/* Contact Profile */}
          <div className="text-center mb-6 pb-6 border-b border-border">
            <div className="mb-4 flex justify-center">
              <Avatar className="w-24 h-24 sm:w-20 sm:h-20 lg:w-24 lg:h-24">
                {currentConversation.other_participant.avatar && (
                  <AvatarImage
                    src={currentConversation.other_participant.avatar}
                  />
                )}
                <AvatarFallback className="bg-gradient-to-br from-teal-600 to-teal-700 text-white text-2xl font-semibold">
                  {getInitials(
                    currentConversation.other_participant.display_name
                  )}
                </AvatarFallback>
              </Avatar>
            </div>
            <h3 className="text-lg font-bold">
              {currentConversation.other_participant.display_name}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {currentConversation.other_participant.role === "OFFICE"
                ? t("roles.office")
                : t("roles.sponsor")}
            </p>
            {currentConversation.other_participant.role === "OFFICE" && (
              <Button
                asChild
                variant="outline"
                className="w-full mt-4 rounded-lg border-primary/30 hover:bg-muted transition-colors bg-transparent"
              >
                <Link
                  href={`/dashboard/office-details/${currentConversation.other_participant.id}`}
                >
                  {t("viewProfile")}
                </Link>
              </Button>
            )}
          </div>

          {/* Shared Files */}
          <div>
            <h4 className="font-semibold text-sm mb-4">{t("sharedFiles")}</h4>
            {sharedFiles.length > 0 ? (
              <div className="space-y-2">
                {sharedFiles.map((file, index) => (
                  <a
                    key={index}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-all duration-200 cursor-pointer group"
                  >
                    <div className="text-xl shrink-0 group-hover:scale-110 transition-transform">
                      {file.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-1 group-hover:text-primary transition-colors">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {file.size}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-4">
                {t("noSharedFiles")}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
