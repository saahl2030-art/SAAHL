import { Brain, Shield, Clock, MapPin, Video, RefreshCw } from "lucide-react";
import { motion, Variants } from "framer-motion";
import { useTranslations } from "next-intl";

const FeaturesSection = () => {
  const t = useTranslations("Landing.features");

  const features = [
    {
      icon: Brain,
      title: t("list.ai.title"),
      description: t("list.ai.description"),
      highlight: true,
    },
    {
      icon: Shield,
      title: t("list.certified.title"),
      description: t("list.certified.description"),
    },
    {
      icon: Clock,
      title: t("list.booking.title"),
      description: t("list.booking.description"),
    },
    {
      icon: MapPin,
      title: t("list.emirates.title"),
      description: t("list.emirates.description"),
    },
    {
      icon: Video,
      title: t("list.video.title"),
      description: t("list.video.description"),
    },
    {
      icon: RefreshCw,
      title: t("list.guarantee.title"),
      description: t("list.guarantee.description"),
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
      id="features"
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
            className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4"
            whileHover={{ scale: 1.05 }}
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(var(--primary-rgb), 0)",
                "0 0 0 8px rgba(var(--primary-rgb), 0.1)",
                "0 0 0 0 rgba(var(--primary-rgb), 0)",
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {t("badge")}
          </motion.span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            {t("title")}
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            {t("description")}
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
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
              className={`feature-card ${
                feature.highlight
                  ? "border-primary/30 bg-gradient-to-br from-primary/5 to-transparent"
                  : ""
              }`}
            >
              <motion.div
                className={`icon-container mb-4 ${feature.highlight ? "" : ""}`}
                animate={
                  feature.highlight
                    ? {
                        boxShadow: [
                          "0 0 0 0 rgba(var(--primary-rgb), 0.3)",
                          "0 0 20px 5px rgba(var(--primary-rgb), 0.2)",
                          "0 0 0 0 rgba(var(--primary-rgb), 0.3)",
                        ],
                      }
                    : {}
                }
                transition={{ duration: 2, repeat: Infinity }}
                whileHover={{ rotate: 360, scale: 1.1 }}
              >
                <feature.icon className="w-6 h-6 text-primary-foreground" />
              </motion.div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
};

export default FeaturesSection;
