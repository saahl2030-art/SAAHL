import { Info, XCircle } from "lucide-react";
import { motion, Variants } from "framer-motion";
import { useTranslations } from "next-intl";

const WhatIsSahel = () => {
  const t = useTranslations("Landing.whatIsSahel");
  const notDoList = t.raw("notDo.list") as string[];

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
    hidden: { opacity: 0, y: 60, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  };

  const listItemVariants: Variants = {
    hidden: { opacity: 0, x: -30 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: {
        delay: i * 0.12,
        duration: 0.5,
        ease: "easeOut",
      },
    }),
  };

  return (
    <motion.section
      id="what-is-sahel"
      className="py-20 px-4"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={containerVariants}
    >
      <div className="container max-w-5xl mx-auto">
        {/* Section Header */}
        <motion.div variants={headerVariants} className="text-center mb-12">
          <motion.span
            className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4"
            whileHover={{ scale: 1.05 }}
          >
            {t("badge")}
          </motion.span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-arabic">
            {t("title")}
          </h2>
          <p className="text-muted-foreground max-w-3xl mx-auto text-lg leading-relaxed">
            {t("description")}
          </p>
        </motion.div>

        {/* What platform doesn't do */}
        <motion.div
          variants={cardVariants}
          className="elevated-card p-8 max-w-2xl mx-auto"
          whileHover={{
            y: -5,
            boxShadow: "0 25px 50px rgba(0,0,0,0.1)",
            transition: { duration: 0.3 },
          }}
        >
          <motion.div
            className="flex items-center gap-3 mb-6"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center"
              animate={{ rotate: [0, -5, 5, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Info className="w-5 h-5 text-destructive" />
            </motion.div>
            <h3 className="text-xl font-bold text-foreground font-arabic">
              {t("notDo.title")}
            </h3>
          </motion.div>
          <ul className="space-y-3">
            {notDoList.map((item, index) => (
              <motion.li
                key={index}
                className="flex items-center gap-3 text-muted-foreground"
                custom={index}
                variants={listItemVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                whileHover={{ x: 5 }}
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: index * 0.2,
                  }}
                >
                  <XCircle className="w-5 h-5 text-destructive/70 shrink-0" />
                </motion.div>
                <span>{item}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </div>
    </motion.section>
  );
};

export default WhatIsSahel;
