import {
  Users,
  Building2,
  ArrowLeft,
  Eye,
  GitCompare,
  ClipboardList,
  Clock,
  ShieldCheck,
  Megaphone,
  UserCheck,
  MessageSquareX,
  FolderKanban,
  Sparkles,
} from "lucide-react";
import { motion, Variants } from "framer-motion";
import { useTranslations } from "next-intl";

const UserTypeSection = () => {
  const t = useTranslations("Landing.userType");

  const sponsorBenefits = [
    {
      icon: Eye,
      title: t("sponsor.benefits.direct.title"),
      description: t("sponsor.benefits.direct.description"),
    },
    {
      icon: GitCompare,
      title: t("sponsor.benefits.compare.title"),
      description: t("sponsor.benefits.compare.description"),
    },
    {
      icon: ClipboardList,
      title: t("sponsor.benefits.organize.title"),
      description: t("sponsor.benefits.organize.description"),
    },
    {
      icon: Clock,
      title: t("sponsor.benefits.saveTime.title"),
      description: t("sponsor.benefits.saveTime.description"),
    },
    {
      icon: ShieldCheck,
      title: t("sponsor.benefits.trust.title"),
      description: t("sponsor.benefits.trust.description"),
    },
  ];

  const officeBenefits = [
    {
      icon: Megaphone,
      title: t("office.benefits.channel.title"),
      description: t("office.benefits.channel.description"),
    },
    {
      icon: UserCheck,
      title: t("office.benefits.targeted.title"),
      description: t("office.benefits.targeted.description"),
    },
    {
      icon: MessageSquareX,
      title: t("office.benefits.fewerInquiries.title"),
      description: t("office.benefits.fewerInquiries.description"),
    },
    {
      icon: FolderKanban,
      title: t("office.benefits.management.title"),
      description: t("office.benefits.management.description"),
    },
    {
      icon: Sparkles,
      title: t("office.benefits.professional.title"),
      description: t("office.benefits.professional.description"),
    },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.1,
      },
    },
  };

  const headerVariants: Variants = {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  };

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: 60, scale: 0.95 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: i * 0.2,
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    }),
  };

  const benefitVariants: Variants = {
    hidden: { opacity: 0, x: -20 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: {
        delay: 0.3 + i * 0.1,
        duration: 0.5,
        ease: "easeOut" as const,
      },
    }),
  };

  return (
    <motion.section
      className="py-20 px-4"
      initial="hidden"
      whileInView="visible"
      id="user-type"
      viewport={{ once: true, margin: "-100px" }}
      variants={containerVariants}
    >
      <div className="container max-w-5xl mx-auto">
        {/* Section Header */}
        <motion.div variants={headerVariants} className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-arabic">
            {t("title")}
          </h2>
        </motion.div>

        {/* User Type Cards */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Sponsor Card */}
          <motion.div
            custom={0}
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            whileHover={{
              y: -8,
              boxShadow: "0 30px 60px rgba(0,0,0,0.12)",
              transition: { duration: 0.3 },
            }}
            className="elevated-card p-8"
          >
            <div className="text-center mb-8">
              <motion.span
                className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4"
                whileHover={{ scale: 1.05 }}
              >
                {t("sponsor.badge")}
              </motion.span>
              <motion.div
                className="icon-container w-16 h-16 mx-auto mb-4"
                animate={{
                  boxShadow: [
                    "0 0 0 0 rgba(var(--primary-rgb), 0)",
                    "0 0 30px 10px rgba(var(--primary-rgb), 0.2)",
                    "0 0 0 0 rgba(var(--primary-rgb), 0)",
                  ],
                }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <Users className="w-8 h-8 text-primary-foreground" />
              </motion.div>
              <h3 className="text-2xl font-bold text-foreground mb-2 font-arabic">
                {t("sponsor.title")}
              </h3>
              <p className="text-muted-foreground">
                {t("sponsor.description")}
              </p>
            </div>

            <div className="space-y-4 mb-8">
              {sponsorBenefits.map((benefit, index) => (
                <motion.div
                  key={benefit.title}
                  custom={index}
                  variants={benefitVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  whileHover={{ x: 5 }}
                  className="flex items-start gap-3"
                >
                  <motion.div
                    className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"
                    whileHover={{ scale: 1.1, rotate: 5 }}
                  >
                    <benefit.icon className="w-5 h-5 text-primary" />
                  </motion.div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      {benefit.title}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {benefit.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.button
              className="btn-hero w-full flex items-center justify-center gap-2"
              whileHover={{
                scale: 1.03,
                boxShadow: "0 15px 30px rgba(0,0,0,0.15)",
              }}
              whileTap={{ scale: 0.98 }}
            >
              <span>{t("sponsor.cta")}</span>
              <ArrowLeft className="w-5 h-5" />
            </motion.button>
          </motion.div>

          {/* Office Card */}
          <motion.div
            custom={1}
            variants={cardVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            whileHover={{
              y: -8,
              boxShadow: "0 30px 60px rgba(0,0,0,0.12)",
              transition: { duration: 0.3 },
            }}
            className="elevated-card p-8 bg-gradient-to-br from-secondary/5 to-transparent"
          >
            <div className="text-center mb-8">
              <motion.span
                className="inline-block px-4 py-1.5 rounded-full bg-secondary/10 text-secondary text-sm font-medium mb-4"
                whileHover={{ scale: 1.05 }}
              >
                {t("office.badge")}
              </motion.span>
              <motion.div
                className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center mx-auto mb-4"
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                <Building2 className="w-8 h-8 text-secondary-foreground" />
              </motion.div>
              <h3 className="text-2xl font-bold text-foreground mb-2 font-arabic">
                {t("office.title")}
              </h3>
              <p className="text-muted-foreground">{t("office.description")}</p>
            </div>

            <div className="space-y-4 mb-8">
              {officeBenefits.map((benefit, index) => (
                <motion.div
                  key={benefit.title}
                  custom={index}
                  variants={benefitVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  whileHover={{ x: 5 }}
                  className="flex items-start gap-3"
                >
                  <motion.div
                    className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0"
                    whileHover={{ scale: 1.1, rotate: 5 }}
                  >
                    <benefit.icon className="w-5 h-5 text-secondary" />
                  </motion.div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      {benefit.title}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {benefit.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.button
              className="btn-secondary w-full flex items-center justify-center gap-2"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
            >
              <span>{t("office.cta")}</span>
              <ArrowLeft className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
};

export default UserTypeSection;
