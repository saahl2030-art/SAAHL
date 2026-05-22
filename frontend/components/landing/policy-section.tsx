import {
  Shield,
  XCircle,
  Wallet,
  Users,
  Database,
  FileCheck,
} from "lucide-react";
import { motion, Variants } from "framer-motion";
import { useTranslations } from "next-intl";

const PolicySection = () => {
  const t = useTranslations("Landing.policy");

  const policies = [
    {
      icon: Shield,
      title: t("list.regulatory.title"),
      description: t("list.regulatory.description"),
    },
    {
      icon: XCircle,
      title: t("list.noRecruitment.title"),
      description: t("list.noRecruitment.description"),
    },
    {
      icon: Wallet,
      title: t("list.noFunds.title"),
      description: t("list.noFunds.description"),
    },
    {
      icon: Users,
      title: t("list.neutral.title"),
      description: t("list.neutral.description"),
    },
    {
      icon: Database,
      title: t("list.responsibility.title"),
      description: t("list.responsibility.description"),
    },
    {
      icon: FileCheck,
      title: t("list.compliance.title"),
      description: t("list.compliance.description"),
    },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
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
    hidden: { opacity: 0, y: 50, rotateX: -10 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      rotateX: 0,
      transition: {
        delay: i * 0.1,
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    }),
  };

  return (
    <motion.section
      className="py-20 px-4 bg-muted/30"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={containerVariants}
    >
      <div className="container max-w-5xl mx-auto">
        {/* Section Header */}
        <motion.div variants={headerVariants} className="text-center mb-16">
          <motion.span
            className="inline-block px-4 py-1.5 rounded-full bg-secondary/10 text-secondary text-sm font-medium mb-4"
            whileHover={{ scale: 1.05 }}
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(var(--secondary-rgb), 0)",
                "0 0 0 8px rgba(var(--secondary-rgb), 0.1)",
                "0 0 0 0 rgba(var(--secondary-rgb), 0)",
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {t("badge")}
          </motion.span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-arabic">
            {t("title")}
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            {t("description")}
          </p>
        </motion.div>

        {/* Policies Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {policies.map((policy, index) => (
            <motion.div
              key={policy.title}
              custom={index}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              whileHover={{
                y: -10,
                scale: 1.03,
                transition: { duration: 0.3 },
              }}
              className="feature-card"
            >
              <motion.div
                className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center mb-4"
                whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
                transition={{ duration: 0.5 }}
              >
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: index * 0.15,
                  }}
                >
                  <policy.icon className="w-6 h-6 text-secondary" />
                </motion.div>
              </motion.div>
              <h3 className="text-lg font-semibold text-foreground mb-2 font-arabic">
                {policy.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {policy.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
};

export default PolicySection;
