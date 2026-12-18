// BAD EXAMPLE: violates engine/banned.json, rules.md (R1-R7), forbidden.json, and ux.md glossary.
import React from 'react';
import { Box, GlassCard } from '@/components/ui'; // Hallucinated / forbidden components

export function BadBookingFormExample() {
  return (
    <Box className="bg-gradient-to-br from-[#F8F7F4] to-[#E5D5C5] p-[27px]">
      <GlassCard className="rounded-3xl shadow-2xl backdrop-blur-lg p-6">
        {/* Violates glossary ('luxury', 'venue', 'ticket') and uses raw hex */}
        <h1 className="text-[#171614] text-[31px]" style={{ fontFamily: "'Poppins', sans-serif" }}>
          Book this luxury venue
        </h1>

        {/* Nested card inside card */}
        <GlassCard className="rounded-2xl shadow-xl p-4 mt-4">
          <input placeholder="Email" className="border-[#B42318]" /> {/* No visible label, colour-only error */}
        </GlassCard>

        {/* Two primary buttons + raw hex + no total price shown + misses loading/empty/error/success */}
        <div className="flex gap-2 mt-4">
          <button className="bg-[#A63E1F] text-white px-3 py-1 rounded-2xl">Save ticket</button>
          <button className="bg-[#A63E1F] text-white px-3 py-1 rounded-2xl">Confirm reservation</button>
        </div>
      </GlassCard>
    </Box>
  );
}
