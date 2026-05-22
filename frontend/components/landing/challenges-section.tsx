import {
  FileSearch,
  GitCompare,
  HelpCircle,
  MessagesSquare,
  Clock,
} from "lucide-react";
import { motion, Variants } from "framer-motion";
import { useTranslations } from "next-intl";

const ChallengesSection = () => {
  const t = useTranslations("Landing.challenges");

  const challenges = [
    {
      icon: FileSearch,
      title: t("list.info.title"),
      description: t("list.info.description"),
    },
    {
      icon: GitCompare,
      title: t("list.compare.title"),
      description: t("list.compare.description"),
    },
    {
      icon: HelpCircle,
      title: t("list.clarity.title"),
      description: t("list.clarity.description"),
    },
    {
      icon: MessagesSquare,
      title: t("list.channels.title"),
      description: t("list.channels.description"),
    },
    {
      icon: Clock,
      title: t("list.exhausting.title"),
      description: t("list.exhausting.description"),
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
    hidden: { opacity: 0, y: 50, scale: 0.9 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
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
            className="inline-block px-4 py-1.5 rounded-full bg-destructive/10 text-destructive text-sm font-medium mb-4"
            whileHover={{ scale: 1.05 }}
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(239, 68, 68, 0)",
                "0 0 0 8px rgba(239, 68, 68, 0.1)",
                "0 0 0 0 rgba(239, 68, 68, 0)",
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

        {/* Challenges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5">
          {challenges.map((challenge, index) => (
            <motion.div
              key={challenge.title}
              custom={index}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              whileHover={{
                y: -10,
                scale: 1.02,
                transition: { duration: 0.3 },
              }}
              className={`feature-card text-center ${
                index < 3 ? "lg:col-span-2" : "lg:col-span-3"
              } ${
                index === 4
                  ? "sm:col-span-2 lg:col-span-3"
                  : "sm:col-span-1 lg:col-span-2"
              }`}
            >
              <motion.div
                className="w-14 h-14 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-4"
                whileHover={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.5 }}
              >
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: index * 0.2,
                  }}
                >
                  <challenge.icon className="w-7 h-7 text-destructive" />
                </motion.div>
              </motion.div>
              <h3 className="text-lg font-semibold text-foreground mb-2 font-arabic">
                {challenge.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {challenge.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
};

export default ChallengesSection;
